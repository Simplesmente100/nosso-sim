import type { SupabaseClient } from "@supabase/supabase-js";
import type { ModerationContentType, ModerationPanelData, PlatformUsage } from "../types/wedding";
import { buildRecoveryRedirectUrl, RECOVERY_FLAG, setFlag } from "../utils/authRedirect";
import { isDeleteConfirmationValid, isHoneypotFilled, translateAuthError, validateReport, TERMS_VERSION, type ReportInput } from "../utils/fase5";
import type { Fase5Service } from "./dataService";

export function createSupabaseFase5(client: SupabaseClient, url: string, anonKey: string): Fase5Service {
  return {
    async requestPasswordReset(email: string, captchaToken?: string): Promise<void> {
      const redirectTo =
        typeof window !== "undefined"
          ? buildRecoveryRedirectUrl(window.location.origin, import.meta.env?.BASE_URL ?? "/")
          : undefined;
      const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
        ...(captchaToken ? { captchaToken } : {})
      });
      if (error) throw new Error(translateAuthError(error.message));
    },

    async hasRecoverySession(): Promise<boolean> {
      const { data } = await client.auth.getSession();
      return Boolean(data.session);
    },

    async updatePassword(newPassword: string): Promise<void> {
      const { error } = await client.auth.updateUser({ password: newPassword });
      if (error) throw new Error(translateAuthError(error.message));
    },

    onPasswordRecovery(callback: () => void): () => void {
      const { data } = client.auth.onAuthStateChange((event) => {
        if (event === "PASSWORD_RECOVERY") {
          setFlag(RECOVERY_FLAG);
          callback();
        }
      });
      return () => data.subscription.unsubscribe();
    },

    async deleteMyAccount(confirmation: string): Promise<void> {
      if (!isDeleteConfirmationValid(confirmation)) {
        throw new Error("Digite EXCLUIR para confirmar a exclusão da conta.");
      }
      const { data: userData } = await client.auth.getUser();
      if (!userData.user) throw new Error("Faça login para excluir a conta.");

      // 1. Remove os arquivos pelo Storage (o banco não permite apagar arquivos diretamente).
      const { data: files, error: listError } = await client.rpc("listar_arquivos_da_minha_conta");
      if (listError) throw new Error(listError.message);
      const byBucket = new Map<string, string[]>();
      for (const f of (files ?? []) as Array<{ bucket: string; caminho: string }>) {
        byBucket.set(f.bucket, [...(byBucket.get(f.bucket) ?? []), f.caminho]);
      }
      for (const [bucket, paths] of byBucket) {
        for (let i = 0; i < paths.length; i += 100) {
          const { error } = await client.storage.from(bucket).remove(paths.slice(i, i + 100));
          if (error) throw new Error(`Não foi possível apagar as fotos (${error.message}). Tente novamente.`);
        }
      }

      // 2. Apaga a conta e todos os dados no banco (função segura que só age sobre o próprio usuário).
      const { error } = await client.rpc("excluir_minha_conta", { p_confirmacao: confirmation.trim().toUpperCase() });
      if (error) throw new Error(error.message);
      await client.auth.signOut({ scope: "local" }).catch(() => undefined);
    },

    async submitReport(input: ReportInput): Promise<void> {
      if (isHoneypotFilled(input.website)) return;
      const problem = validateReport(input);
      if (problem) throw new Error(problem);
      const { error } = await client.rpc("enviar_denuncia_publica", {
        p_tipo: input.tipo,
        p_alvo_id: input.alvo_id,
        p_motivo: input.motivo,
        p_detalhes: (input.detalhes ?? "").trim(),
        p_contato: (input.contato ?? "").trim(),
        p_casamento_id: input.casamento_id ?? null
      });
      if (error) throw new Error(error.message);
    },

    async isPlatformAdmin(): Promise<boolean> {
      const { data: session } = await client.auth.getSession();
      if (!session.session) return false;
      const { data, error } = await client.rpc("sou_admin_plataforma");
      if (error) return false;
      return data === true;
    },

    async getModerationPanel(): Promise<ModerationPanelData> {
      const { data, error } = await client.rpc("admin_listar_moderacao");
      if (error) throw new Error(error.message);
      const d = (data ?? {}) as Partial<ModerationPanelData>;
      return {
        denuncias: d.denuncias ?? [],
        casamentos: d.casamentos ?? [],
        recados: d.recados ?? [],
        fotos_convidados: d.fotos_convidados ?? [],
        fornecedores: d.fornecedores ?? [],
        avaliacoes: d.avaliacoes ?? [],
        log: d.log ?? []
      };
    },

    async moderatePlatformContent(tipo: ModerationContentType, alvoId: string, ocultar: boolean, denunciaId?: string, nota?: string) {
      const { error } = await client.rpc("admin_moderar_conteudo", {
        p_tipo: tipo,
        p_alvo_id: alvoId,
        p_ocultar: ocultar,
        p_denuncia_id: denunciaId ?? null,
        p_nota: nota ?? ""
      });
      if (error) throw new Error(error.message);
    },

    async resolveReport(denunciaId, status, nota) {
      const { error } = await client.rpc("admin_resolver_denuncia", {
        p_denuncia_id: denunciaId,
        p_status: status,
        p_nota: nota ?? ""
      });
      if (error) throw new Error(error.message);
    },

    async getPlatformUsage(): Promise<PlatformUsage> {
      const { data, error } = await client.rpc("admin_uso_plataforma");
      if (error) throw new Error(error.message);
      return data as PlatformUsage;
    },

    async checkBackendHealth(): Promise<boolean> {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        const res = await fetch(`${url.replace(/\/$/, "")}/auth/v1/health`, {
          headers: { apikey: anonKey },
          signal: controller.signal
        });
        clearTimeout(timer);
        return res.ok;
      } catch {
        return false;
      }
    }
  };
}

export { TERMS_VERSION };
