import type { Account, Lead, Scope, Workspace } from "@/lib/contracts";

export const account: Account = {
  name: "Morgan Lee",
  memberships: [
    { id: "alder", name: "Alder & Co." },
    { id: "linden", name: "Linden Group" },
  ],
};

const campaignList: Workspace["campaigns"] = [
  {
    id: "renewals",
    name: "Service renewals",
    brief: {
      goal: "Confirm renewal plans",
      instructions:
        "Ask about the current service and confirm whether the customer wants a renewal quote.",
    },
  },
  {
    id: "follow-up",
    name: "Enquiry follow-up",
    brief: {
      goal: "Follow up on enquiries",
      instructions: "Confirm the service requested and ask for a suitable time to follow up.",
    },
  },
];

export const workspaces = new Map<string, Workspace>([
  ["alder", { role: "Manager", timeZone: "Asia/Kolkata", campaigns: campaignList }],
  ["linden", { role: "Manager", timeZone: "America/New_York", campaigns: campaignList }],
]);

const given = [
  "Ari",
  "Mira",
  "Rory",
  "Dev",
  "Nora",
  "Sam",
  "Noor",
  "Jay",
  "Leah",
  "Uma",
  "Ren",
  "Ira",
  "Asha",
];
const family = ["Shah", "Patel", "Kelly", "Parker", "Roy", "Sharma", "Taylor", "Bell"];
const trade = ["Supply", "Print", "Market", "Studio", "Textiles", "Tools", "Trading", "Auto"];
const company = ["Oak", "Cedar", "Birch", "Elm", "Maple", "Pine", "Ash", "Willow"];
const cities = {
  alder: ["Bengaluru", "Mumbai", "Chennai", "Hyderabad", "Pune"],
  linden: ["Boston", "New York", "Newark", "Hartford", "Providence"],
};

export function fixtureLeads({ org, campaign }: Scope): Lead[] {
  const region = org === "alder" ? "alder" : "linden";
  const segment = campaign === "renewals" ? 1 : 2;
  const prefix = region === "alder" ? "AL" : "LI";
  return Array.from({ length: segment === 1 ? 53 : 32 }, (_, i) => {
    const index = i + segment - 1;
    const consent = i % 11 === 4 ? "Do not call" : i % 7 === 2 ? "Missing consent" : "Granted";
    const brand =
      index === 17
        ? "A_% Print"
        : `${company[index % 8]} ${trade[(index + Math.floor(index / 8)) % trade.length]}`;
    return {
      id: `${region === "alder" ? "aaaa" : "bbbb"}000${segment}-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
      reference: `${prefix}-${segment}${String(i + 1).padStart(3, "0")}`,
      name: `${given[(index + (region === "alder" ? 0 : 3)) % given.length]} ${family[index % family.length]}`,
      business: region === "alder" ? brand : `East ${brand}`,
      city: cities[region][index % 5],
      consent,
      eligible: consent === "Granted",
      interest: i % 4 === 0 ? "Unknown" : i % 3 === 0 ? "Not interested" : "Interested",
      analysis: i % 4 === 0 ? "Not available" : "Available",
      updatedAt: new Date(Date.UTC(2026, 11, 10, 10) - i * 5700000).toISOString(),
    };
  });
}
