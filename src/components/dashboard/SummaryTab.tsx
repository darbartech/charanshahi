"use client";

import React from "react";
import { Job, Location } from "./shared";

type Props = {
  locations: Location[];
  jobs: Job[];
  onSelectLocation: (locationId: number) => void;
};

export default function SummaryTab({ locations, jobs, onSelectLocation }: Props) {
  const rows = locations
    .filter(l => l.active || jobs.some(j => j.locationId === l.id))
    .map(loc => {
      const lj = jobs.filter(j => j.locationId === loc.id);
      return {
        location: loc,
        total: lj.length,
        pending: lj.filter(j => j.status === "बाँकी").length,
        progress: lj.filter(j => j.status === "काम हुँदै").length,
        stopped: lj.filter(j => j.status === "रोकिएको").length,
        done: lj.filter(j => j.status === "सम्पन्न").length,
      };
    });

  return (
    <section id="panel-summary" role="tabpanel" aria-labelledby="tab-summary">
      <div className="panel">
        <h2>स्थान अनुसार सारांश</h2>
        <div className="table-wrap sticky-col-wrap">
          <table className="summary-table">
            <thead>
              <tr>
                <th className="sticky-col" scope="col">स्थान</th>
                <th className="num" scope="col">जम्मा</th>
                <th className="num" scope="col">बाँकी</th>
                <th className="num" scope="col">काम हुँदै</th>
                <th className="num" scope="col">रोकिएको</th>
                <th className="num" scope="col">सम्पन्न</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(s => (
                <tr key={s.location.id} className="clickable-row" onClick={() => onSelectLocation(s.location.id)}>
                  <td className="sticky-col">
                    <button type="button" className="link-btn" onClick={(e) => { e.stopPropagation(); onSelectLocation(s.location.id); }}>{s.location.name}</button>
                  </td>
                  <td className="num">{s.total}</td>
                  <td className="num">{s.pending}</td>
                  <td className="num">{s.progress}</td>
                  <td className="num">{s.stopped}</td>
                  <td className="num">{s.done}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
