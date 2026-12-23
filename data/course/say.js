// A short recorded exercise made for one lesson. film: 1 asks people to film themselves.
export const say = (prompt, frame, tip, checks, o = {}) => ({ say: { prompt, frame, tip, checks, secs: o.secs || [30, 60], film: !!o.film } });
