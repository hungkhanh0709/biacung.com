// Poll definitions live in data/vote/*.json so the page and the API share one list of options.
import andersenS500 from "../../data/vote/andersen-s500.json" with { type: "json" };
import chauchaubook from "../../data/vote/chauchaubook.json" with { type: "json" };

const POLLS = new Map([andersenS500, chauchaubook].map((poll) => [poll.id, poll]));

export function getPoll(pollId) {
  return POLLS.get(pollId) || null;
}

// "open", "upcoming" or "closed", based on the status field and the optional time window.
export function getPollStatus(poll, now = new Date()) {
  if (!poll || poll.status === "closed") {
    return "closed";
  }

  const time = now.getTime();
  const opensAt = poll.opens_at ? Date.parse(poll.opens_at) : NaN;
  const closesAt = poll.closes_at ? Date.parse(poll.closes_at) : NaN;
  if (!Number.isNaN(opensAt) && time < opensAt) {
    return "upcoming";
  }
  if (!Number.isNaN(closesAt) && time >= closesAt) {
    return "closed";
  }
  return "open";
}
