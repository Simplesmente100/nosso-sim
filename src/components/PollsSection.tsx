import { BarChart3, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { dataService } from "../services";
import type { Poll, PollVote, Wedding } from "../types/wedding";
import { calculatePollResults } from "../utils/planning";
import { isReadOnlySample } from "../utils/sampleSite";

interface PollsSectionProps {
  wedding: Wedding;
  polls: Poll[];
  votes: PollVote[];
  sitePassword?: string;
  onVoted: () => Promise<void>;
}

export function PollsSection({
  wedding,
  polls,
  votes,
  sitePassword,
  onVoted
}: PollsSectionProps) {
  const [guestName, setGuestName] = useState("");
  const [votedIds, setVotedIds] = useState<Record<string, boolean>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  if (polls.length === 0) return null;

  const handleVote = async (pollId: string, optionId: string) => {
    setSubmittingId(pollId);
    setError("");
    try {
      await dataService.votePoll(wedding.id, pollId, optionId, guestName, sitePassword);
      setVotedIds((prev) => ({ ...prev, [pollId]: true }));
      await onVoted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível registrar seu voto.");
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
      <div className="text-center space-y-2">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          Interação com os convidados
        </p>
        <h2 className="wedding-heading text-3xl sm:text-4xl font-semibold">
          Enquetes do Casamento
        </h2>
        <div className="max-w-xs mx-auto pt-2">
          <input
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Seu nome (opcional)"
            className="w-full rounded-full border border-stone-300 bg-white/95 text-stone-900 px-4 py-2 text-xs text-center"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2 text-xs text-rose-800 text-center">
          {error}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        {polls.map((poll) => {
          const results = calculatePollResults(poll, votes);
          const hasVoted = Boolean(votedIds[poll.id]) || !poll.ativa || isReadOnlySample(wedding);
          return (
            <div
              key={poll.id}
              className="rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 p-6 space-y-4 shadow-sm"
            >
              <div>
                <h3 className="font-semibold text-base text-stone-900">{poll.pergunta}</h3>
                <p className="text-xs text-stone-500 mt-1 flex items-center gap-1">
                  <BarChart3 className="w-3.5 h-3.5" />
                  {results.totalVotos} {results.totalVotos === 1 ? "voto" : "votos"}
                  {!poll.ativa && " • Enquete encerrada"}
                </p>
              </div>

              <div className="space-y-2.5">
                {results.opcoes.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={hasVoted || submittingId === poll.id}
                    onClick={() => void handleVote(poll.id, opt.id)}
                    className="w-full text-left rounded-2xl border border-stone-200 p-3 transition hover:border-stone-400 disabled:cursor-default relative overflow-hidden"
                  >
                    {hasVoted && (
                      <div
                        className="absolute inset-y-0 left-0 opacity-15 transition-all duration-300"
                        style={{
                          width: `${opt.percentual}%`,
                          backgroundColor: wedding.cores.primaria
                        }}
                      />
                    )}
                    <div className="relative flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-stone-800">{opt.texto}</span>
                      {hasVoted && (
                        <span className="text-xs font-semibold" style={{ color: wedding.cores.primaria }}>
                          {opt.percentual}% ({opt.votos})
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>

              {votedIds[poll.id] && (
                <p className="text-xs text-emerald-700 flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  Voto registrado! Obrigado por participar.
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
