import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  BetaFeedback,
  BetaFeedbackInput,
  BetaFeedbackStatus,
  ClientErrorInput,
  ClientErrorLog
} from "../types/wedding";
import type { Fase6Service } from "./dataService";

export function createSupabaseFase6(client: SupabaseClient): Fase6Service {
  return {
    async logClientError(input: ClientErrorInput): Promise<void> {
      const { error } = await client.rpc("registrar_erro_cliente", {
        p_tipo: input.tipo,
        p_mensagem: input.mensagem,
        p_pilha: input.pilha ?? "",
        p_rota: input.rota ?? "",
        p_origem: input.origem ?? "",
        p_versao: input.versao ?? "",
        p_navegador: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 160) : ""
      });
      if (error) throw new Error(error.message);
    },

    async adminListClientErrors(): Promise<ClientErrorLog[]> {
      const { data, error } = await client.rpc("admin_listar_erros");
      if (error) throw new Error(error.message);
      return (data ?? []) as ClientErrorLog[];
    },

    async adminUpdateClientError(id: string, resolvido: boolean, excluir = false): Promise<void> {
      const { error } = await client.rpc("admin_atualizar_erro", { p_id: id, p_resolvido: resolvido, p_excluir: excluir });
      if (error) throw new Error(error.message);
    },

    async submitBetaFeedback(input: BetaFeedbackInput): Promise<void> {
      const { error } = await client.rpc("enviar_feedback_beta", {
        p_tipo: input.tipo,
        p_nota: input.nota ?? null,
        p_mensagem: input.mensagem.trim(),
        p_pagina: input.pagina ?? "",
        p_contato: (input.contato ?? "").trim()
      });
      if (error) throw new Error(error.message);
    },

    async adminListBetaFeedback(): Promise<BetaFeedback[]> {
      const { data, error } = await client.rpc("admin_listar_feedback");
      if (error) throw new Error(error.message);
      return (data ?? []) as BetaFeedback[];
    },

    async adminUpdateBetaFeedback(id: string, status: BetaFeedbackStatus, excluir = false): Promise<void> {
      const { error } = await client.rpc("admin_atualizar_feedback", { p_id: id, p_status: status, p_excluir: excluir });
      if (error) throw new Error(error.message);
    }
  };
}
