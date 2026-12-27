"use client";

import React from "react";

export type MaterialRow = { name: string; quantity: string; unit: string; locations: string[] };

export default function MaterialsTab({ rows }: { rows: MaterialRow[] }) {
  return (
    <section id="panel-materials" role="tabpanel" aria-labelledby="tab-materials">
      <div className="panel">
        <h2>सामान सूची</h2>
        <p className="muted" style={{ margin: "0 0 16px" }}>बाँकी / रोकिएको / काम हुँदै कामहरूका लागि चाहिने सामान (नाम + एकाइ अनुसार जोडिएको)।</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">सामान</th>
                <th className="num" scope="col">परिमाण</th>
                <th scope="col">एकाइ</th>
                <th scope="col">स्थान</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={4} className="muted">कुनै सामान छैन।</td></tr>
              ) : rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.name}</td>
                  <td className="num">{r.quantity || "-"}</td>
                  <td>{r.unit || "-"}</td>
                  <td>{r.locations.join(", ") || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
