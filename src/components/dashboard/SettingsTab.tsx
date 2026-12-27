"use client";

import React from "react";
import { Location, QuotationCategory, WorkType } from "./shared";

export type SettingKind = "locations" | "work-types" | "quotation-categories";

type Props = {
  locations: Location[];
  workTypes: WorkType[];
  categories: QuotationCategory[];
  newLocation: string;
  setNewLocation: (v: string) => void;
  newWorkType: string;
  setNewWorkType: (v: string) => void;
  newCategory: string;
  setNewCategory: (v: string) => void;
  settingsBusy: string;
  onAdd: (kind: SettingKind, name: string, clear: () => void) => void;
  onRemove: (kind: SettingKind, id: number, label: string) => void;
};

export default function SettingsTab(p: Props) {
  return (
    <section id="panel-settings" role="tabpanel" aria-labelledby="tab-settings">
      <div className="settings-grid">
        <div className="panel">
          <h2>स्थानहरू</h2>
          <form className="row add-row" onSubmit={(e) => { e.preventDefault(); p.onAdd("locations", p.newLocation, () => p.setNewLocation("")); }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="newLocation">नयाँ स्थान</label>
              <input id="newLocation" value={p.newLocation} onChange={(e) => p.setNewLocation(e.target.value)} placeholder="स्थानको नाम" />
            </div>
            <button className="btn" type="submit" disabled={p.settingsBusy === "locations"}>थप्नुहोस्</button>
          </form>
          <ul className="list-clean">
            {p.locations.map(l => (
              <li key={l.id}>
                <span>{l.name} {!l.active && <span className="muted">(निष्क्रिय)</span>}</span>
                {l.active && <button type="button" className="btn btn-small btn-danger" onClick={() => p.onRemove("locations", l.id, l.name)}>हटाउनुहोस्</button>}
              </li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <h2>कामको प्रकार</h2>
          <form className="row add-row" onSubmit={(e) => { e.preventDefault(); p.onAdd("work-types", p.newWorkType, () => p.setNewWorkType("")); }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="newWorkType">नयाँ कामको प्रकार</label>
              <input id="newWorkType" value={p.newWorkType} onChange={(e) => p.setNewWorkType(e.target.value)} placeholder="कामको प्रकार" />
            </div>
            <button className="btn" type="submit" disabled={p.settingsBusy === "work-types"}>थप्नुहोस्</button>
          </form>
          <ul className="list-clean">
            {p.workTypes.map(w => (
              <li key={w.id}>
                <span>{w.name} {!w.active && <span className="muted">(निष्क्रिय)</span>}</span>
                {w.active && <button type="button" className="btn btn-small btn-danger" onClick={() => p.onRemove("work-types", w.id, w.name)}>हटाउनुहोस्</button>}
              </li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <h2>कोटेसन श्रेणी</h2>
          <form className="row add-row" onSubmit={(e) => { e.preventDefault(); p.onAdd("quotation-categories", p.newCategory, () => p.setNewCategory("")); }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="newCategory">नयाँ श्रेणी</label>
              <input id="newCategory" value={p.newCategory} onChange={(e) => p.setNewCategory(e.target.value)} placeholder="श्रेणीको नाम" />
            </div>
            <button className="btn" type="submit" disabled={p.settingsBusy === "quotation-categories"}>थप्नुहोस्</button>
          </form>
          <ul className="list-clean">
            {p.categories.map(c => (
              <li key={c.id}>
                <span>{c.name} {!c.active && <span className="muted">(निष्क्रिय)</span>}</span>
                {c.active && <button type="button" className="btn btn-small btn-danger" onClick={() => p.onRemove("quotation-categories", c.id, c.name)}>हटाउनुहोस्</button>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
