import { filterApps, normalizeText, sortApps } from "../src/lib/apps";

const apps = [
  { packageName: "com.whatsapp", label: "WhatsApp", icon: null },
  { packageName: "com.google.android.youtube", label: "YouTube", icon: null },
  { packageName: "fr.montieur.ete", label: "Été Montieur", icon: null },
  { packageName: "org.telegram.messenger", label: "Telegram", icon: null },
];

describe("normalizeText", () => {
  it("casse la casse, trim et retire les accents", () => {
    expect(normalizeText("  ÉTÉ  ")).toBe("ete");
    expect(normalizeText("WhatsApp")).toBe("whatsapp");
  });
});

describe("filterApps (recherche du sélecteur)", () => {
  it("retourne tout quand la recherche est vide", () => {
    expect(filterApps(apps, "")).toHaveLength(4);
    expect(filterApps(apps, "   ")).toHaveLength(4);
  });

  it("filtre par nom insensible à la casse et aux accents", () => {
    const result = filterApps(apps, "ete");
    expect(result.map((a) => a.packageName)).toEqual(["fr.montieur.ete"]);
  });

  it("filtre aussi par nom de package", () => {
    const result = filterApps(apps, "telegram.messenger");
    expect(result.map((a) => a.label)).toEqual(["Telegram"]);
  });

  it("retourne un tableau vide si rien ne correspond", () => {
    expect(filterApps(apps, "tiktok")).toEqual([]);
  });
});

describe("sortApps", () => {
  it("trie par libellé en français sans modifier le tableau d'origine", () => {
    const sorted = sortApps(apps);
    expect(sorted.map((a) => a.label)).toEqual([
      "Été Montieur",
      "Telegram",
      "WhatsApp",
      "YouTube",
    ]);
    expect(apps[0].label).toBe("WhatsApp");
  });
});
