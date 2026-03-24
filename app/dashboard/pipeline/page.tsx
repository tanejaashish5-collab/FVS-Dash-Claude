"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import type { FullPipelineDeal, PendingProposal } from "@/app/lib/atlas-types";

/* ─── Helpers ─── */

function safeParse(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    return typeof raw === "object" ? raw : JSON.parse(raw);
  } catch {
    return {};
  }
}

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
}

function buildOutreachText(deal: FullPipelineDeal, proposal: PendingProposal | null): string {
  const notes = safeParse(deal.notes);
  const content = proposal ? safeParse(proposal.content) : {};
  const pricing = proposal ? safeParse(proposal.pricing) : {};
  const roi = proposal ? safeParse(proposal.roi_estimate) : {};

  const lines: string[] = [];
  lines.push(`Subject: ${String(content.subject || `Automation solution for ${deal.company_name}`)}`);
  lines.push("");
  if (notes.outreach_hook) {
    lines.push(String(notes.outreach_hook));
    lines.push("");
  }
  if (content.executive_summary) {
    lines.push(String(content.executive_summary));
    lines.push("");
  }
  if (content.proposed_solution) {
    lines.push("What we'd build:");
    lines.push(String(content.proposed_solution));
    lines.push("");
  }
  if (pricing.recommended) {
    lines.push(`Recommended tier: ${String(pricing.recommended).toUpperCase()}`);
    if (pricing.justification) lines.push(String(pricing.justification));
    lines.push("");
  }
  if (roi.monthly_savings_aud) {
    lines.push(`Estimated savings: $${Number(roi.monthly_savings_aud).toLocaleString()}/mo`);
    if (roi.payback_weeks) lines.push(`Payback: ${roi.payback_weeks} weeks`);
    lines.push("");
  }
  if (content.next_steps) {
    lines.push(String(content.next_steps));
  }
  return lines.join("\n");
}

/* ─── Proposal Detail Card ─── */

function DealCard({ deal, defaultExpanded }: { deal: FullPipelineDeal; defaultExpanded: boolean }) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [copied, setCopied] = useState(false);

  const opp = deal.atlas_opportunities;
  const proposal = deal.proposals?.[0] ?? null;
  const notes = safeParse(deal.notes);
  const content = proposal ? safeParse(proposal.content) : {};
  const pricing = proposal ? safeParse(proposal.pricing) : {};
  const roi = proposal ? safeParse(proposal.roi_estimate) : {};

  const hasEmail = deal.contact_email && deal.contact_email !== "MANUAL_DM_REQUIRED";
  const scoreColor =
    (opp?.sonnet_score ?? 0) >= 80
      ? "text-[var(--accent-emerald)]"
      : (opp?.sonnet_score ?? 0) >= 60
      ? "text-[var(--accent-amber)]"
      : "text-[var(--text-muted)]";

  const handleCopy = () => {
    copyToClipboard(buildOutreachText(deal, proposal));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="glass rounded-xl overflow-hidden">
      {/* Header — always visible */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full text-left p-4 hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold">
                {deal.company_name || "Unknown Company"}
              </span>
              {opp?.sonnet_score != null && (
                <span className={`text-xs font-bold ${scoreColor}`}>
                  {opp.sonnet_score}/100
                </span>
              )}
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/5 text-[var(--text-muted)]">
                {deal.stage}
              </span>
              {!hasEmail && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--accent-amber)]/10 text-[var(--accent-amber)]">
                  DM required
                </span>
              )}
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-1">
              {opp?.target_vertical || "General"} &middot; {deal.contact_name || "Unknown"}
              {opp?.source && ` &middot; via ${opp.source}`}
            </div>
            {notes.pain_point && (
              <div className="text-xs text-[var(--text-secondary)] mt-1.5 line-clamp-2">
                {String(notes.pain_point)}
              </div>
            )}
          </div>

          <div className="text-right shrink-0">
            <div className="text-sm font-bold text-[var(--accent-emerald)]">
              ${(deal.deal_value ?? 0).toLocaleString()}
            </div>
            <div className="text-[10px] text-[var(--text-muted)]">
              {deal.currency || "AUD"}/mo
            </div>
            <div className="text-[10px] text-[var(--text-muted)] mt-1">
              {expanded ? "Collapse" : "Expand"}
            </div>
          </div>
        </div>

        {/* Quick stats row */}
        <div className="flex items-center gap-4 mt-2 text-[10px] text-[var(--text-muted)]">
          {notes.hours_lost_weekly && (
            <span>{String(notes.hours_lost_weekly)}h/wk wasted</span>
          )}
          {notes.urgency && (
            <span
              className={
                notes.urgency === "high"
                  ? "text-[var(--accent-rose)]"
                  : "text-[var(--text-muted)]"
              }
            >
              {String(notes.urgency)} urgency
            </span>
          )}
          {deal.followup_count > 0 && (
            <span>{deal.followup_count} follow-up{deal.followup_count > 1 ? "s" : ""}</span>
          )}
          {proposal && <span>Proposal ready</span>}
        </div>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-white/5 p-4 space-y-4">
          {/* Source link + actions */}
          <div className="flex items-center gap-3 flex-wrap">
            {opp?.source_url && (
              <a
                href={opp.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)] hover:bg-[var(--accent-cyan)]/20 transition-colors"
              >
                View original {opp.source === "reddit" ? "Reddit post" : "source"}
              </a>
            )}
            {proposal && (
              <button
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent-emerald)]/10 text-[var(--accent-emerald)] hover:bg-[var(--accent-emerald)]/20 transition-colors"
              >
                {copied ? "Copied!" : "Copy outreach text"}
              </button>
            )}
          </div>

          {/* Outreach hook */}
          {notes.outreach_hook && (
            <div className="p-3 rounded-lg bg-[var(--accent-indigo)]/5 border border-[var(--accent-indigo)]/20">
              <div className="text-[10px] font-semibold text-[var(--accent-indigo)] uppercase tracking-wider mb-1">
                Opening hook
              </div>
              <div className="text-sm text-[var(--text-primary)]">
                {String(notes.outreach_hook)}
              </div>
            </div>
          )}

          {/* Opportunity description */}
          {opp?.description && (
            <div>
              <div className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                Opportunity
              </div>
              <div className="text-xs text-[var(--text-secondary)]">
                {opp.description}
              </div>
            </div>
          )}

          {/* Proposal content */}
          {proposal ? (
            <div className="space-y-3">
              <div className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                Generated proposal
              </div>

              {content.executive_summary && (
                <div className="p-3 rounded-lg bg-white/[0.02]">
                  <div className="text-[10px] font-semibold text-[var(--accent-emerald)] uppercase tracking-wider mb-1">
                    Executive Summary
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {String(content.executive_summary)}
                  </div>
                </div>
              )}

              {content.problem_statement && (
                <div className="p-3 rounded-lg bg-white/[0.02]">
                  <div className="text-[10px] font-semibold text-[var(--accent-rose)] uppercase tracking-wider mb-1">
                    Problem
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {String(content.problem_statement)}
                  </div>
                </div>
              )}

              {content.proposed_solution && (
                <div className="p-3 rounded-lg bg-white/[0.02]">
                  <div className="text-[10px] font-semibold text-[var(--accent-cyan)] uppercase tracking-wider mb-1">
                    Proposed Solution
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {String(content.proposed_solution)}
                  </div>
                </div>
              )}

              {/* Pricing + ROI row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pricing.recommended && (
                  <div className="p-3 rounded-lg bg-white/[0.02]">
                    <div className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                      Pricing
                    </div>
                    <div className="text-sm font-bold text-[var(--accent-emerald)]">
                      {String(pricing.recommended).toUpperCase()} tier
                    </div>
                    {pricing.justification && (
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        {String(pricing.justification)}
                      </div>
                    )}
                    {pricing.tiers && typeof pricing.tiers === "object" && (
                      <div className="mt-2 space-y-1">
                        {Object.entries(pricing.tiers as Record<string, unknown>).map(([tier, details]) => {
                          const d = details as Record<string, unknown>;
                          return (
                            <div key={tier} className="flex items-center justify-between text-xs">
                              <span className="text-[var(--text-secondary)] capitalize">{tier}</span>
                              <span className="font-medium">${String(d?.price_aud ?? d?.price ?? "?")}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {(roi.monthly_savings_aud || roi.payback_weeks) && (
                  <div className="p-3 rounded-lg bg-white/[0.02]">
                    <div className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                      ROI Estimate
                    </div>
                    {roi.monthly_savings_aud && (
                      <div className="text-sm font-bold text-[var(--accent-emerald)]">
                        ${Number(roi.monthly_savings_aud).toLocaleString()}/mo saved
                      </div>
                    )}
                    {roi.payback_weeks && (
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        Payback in {String(roi.payback_weeks)} weeks
                      </div>
                    )}
                    {roi.annual_savings_aud && (
                      <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                        ${Number(roi.annual_savings_aud).toLocaleString()}/yr total
                      </div>
                    )}
                  </div>
                )}
              </div>

              {content.timeline && (
                <div className="p-3 rounded-lg bg-white/[0.02]">
                  <div className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                    Timeline
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {String(content.timeline)}
                  </div>
                </div>
              )}

              {content.next_steps && (
                <div className="p-3 rounded-lg bg-white/[0.02]">
                  <div className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                    Next Steps
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {String(content.next_steps)}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-white/[0.02] text-xs text-[var(--text-muted)]">
              No proposal generated for this deal yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Main Page ─── */

type SortKey = "value" | "score" | "date";

export default function PipelinePage() {
  const [deals, setDeals] = useState<FullPipelineDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("value");
  const [filterStage, setFilterStage] = useState<string>("all");
  const [onlyWithProposal, setOnlyWithProposal] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/atlas?resource=deals");
        const json = await res.json();
        setDeals(json.data ?? []);
        setLive(json.live ?? false);
      } catch {
        setDeals([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stages = useMemo(() => {
    const s = new Set(deals.map((d) => d.stage));
    return Array.from(s).sort();
  }, [deals]);

  const filtered = useMemo(() => {
    let list = deals;
    if (filterStage !== "all") {
      list = list.filter((d) => d.stage === filterStage);
    }
    if (onlyWithProposal) {
      list = list.filter((d) => d.proposals.length > 0);
    }
    list = [...list].sort((a, b) => {
      if (sortBy === "value") return b.deal_value - a.deal_value;
      if (sortBy === "score") {
        const sa = a.atlas_opportunities?.sonnet_score ?? 0;
        const sb = b.atlas_opportunities?.sonnet_score ?? 0;
        return sb - sa;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
    return list;
  }, [deals, filterStage, onlyWithProposal, sortBy]);

  const totalValue = useMemo(
    () => filtered.reduce((sum, d) => sum + d.deal_value, 0),
    [filtered]
  );
  const withProposals = useMemo(
    () => filtered.filter((d) => d.proposals.length > 0).length,
    [filtered]
  );
  const withEmail = useMemo(
    () =>
      filtered.filter(
        (d) => d.contact_email && d.contact_email !== "MANUAL_DM_REQUIRED"
      ).length,
    [filtered]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-[var(--text-muted)]">Loading deals...</div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Pipeline & Proposals</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Review proposals, copy outreach text, contact leads
          </p>
        </div>
        {!live && (
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-[var(--accent-amber)]/10 text-[var(--accent-amber)]">
            Demo Data
          </span>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold">{filtered.length}</div>
          <div className="text-xs text-[var(--text-muted)]">Deals</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-[var(--accent-emerald)]">
            ${totalValue.toLocaleString()}
          </div>
          <div className="text-xs text-[var(--text-muted)]">Pipeline MRR</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-[var(--accent-cyan)]">
            {withProposals}
          </div>
          <div className="text-xs text-[var(--text-muted)]">With proposals</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className={`text-2xl font-bold ${withEmail > 0 ? "text-[var(--accent-emerald)]" : "text-[var(--accent-amber)]"}`}>
            {withEmail}
          </div>
          <div className="text-xs text-[var(--text-muted)]">Have email</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-[var(--text-muted)]">Sort:</span>
          {(["value", "score", "date"] as const).map((key) => (
            <button
              key={key}
              onClick={() => setSortBy(key)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                sortBy === key
                  ? "bg-[var(--accent-indigo)]/10 text-[var(--accent-indigo)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              {key === "value" ? "Deal value" : key === "score" ? "AI score" : "Newest"}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-[var(--text-muted)]">Stage:</span>
          <button
            onClick={() => setFilterStage("all")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              filterStage === "all"
                ? "bg-[var(--accent-indigo)]/10 text-[var(--accent-indigo)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
            }`}
          >
            All
          </button>
          {stages.map((s) => (
            <button
              key={s}
              onClick={() => setFilterStage(s)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                filterStage === s
                  ? "bg-[var(--accent-indigo)]/10 text-[var(--accent-indigo)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              {s.replace(/_/g, " ")}
            </button>
          ))}
        </div>

        <button
          onClick={() => setOnlyWithProposal((v) => !v)}
          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
            onlyWithProposal
              ? "bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
          }`}
        >
          {onlyWithProposal ? "Showing proposals only" : "Has proposal"}
        </button>
      </div>

      {/* Deal list */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="glass rounded-xl p-8 text-center">
            <div className="text-[var(--text-muted)]">No deals match filters</div>
          </div>
        )}
        {filtered.map((deal, i) => (
          <DealCard key={deal.id} deal={deal} defaultExpanded={i === 0} />
        ))}
      </div>
    </div>
  );
}
