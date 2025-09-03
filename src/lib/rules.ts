import { BusinessProfile, Rule } from "./types";

const byState = (state: string) => (p: BusinessProfile) => p.state.toLowerCase() === state.toLowerCase();
const anyState = (_p: BusinessProfile) => true;

export const rules: Rule[] = [
	{
		id: "us-ein",
		title: "Obtain an Employer Identification Number (EIN)",
		category: "Tax",
		severity: "Required",
		description: "Most businesses need an EIN for tax filings, payroll, and banking.",
		source: [
			{ name: "IRS – Do you need an EIN?", url: "https://www.irs.gov/businesses/small-businesses-self-employed/do-you-need-an-ein" },
		],
		applies: anyState,
		why: (p) => [
			`Business created: ${p.businessName || "(name pending)"}`,
			"EIN is generally needed to open a business bank account and for payroll",
		],
		actions: [
			"Apply for an EIN via the IRS online application",
			"Use your EIN for payroll, 1099s, and bank accounts",
		],
	},
	{
		id: "hipaa-phi",
		title: "HIPAA Privacy and Security Rules",
		category: "Privacy",
		severity: "Required",
		description: "If you handle protected health information (PHI) as a covered entity or business associate, HIPAA applies.",
		source: [
			{ name: "HHS – HIPAA for Professionals", url: "https://www.hhs.gov/hipaa/for-professionals/index.html" },
		],
		applies: (p) => Boolean(p.handlesPHI),
		why: (p) => [
			p.handlesPHI ? "You indicated you handle health information (PHI)" : "",
		].filter(Boolean) as string[],
		actions: [
			"Conduct a HIPAA risk assessment",
			"Appoint a privacy and security officer",
			"Execute BAAs with vendors handling PHI",
		],
	},
	{
		id: "pci-dss",
		title: "PCI DSS Compliance",
		category: "Privacy",
		severity: "Required",
		description: "If you process, store, or transmit cardholder data, follow PCI DSS per your merchant level.",
		source: [
			{ name: "PCI Security Standards Council", url: "https://www.pcisecuritystandards.org/" },
		],
		applies: (p) => Boolean(p.handlesPCI),
		why: (p) => [
			p.handlesPCI ? "You indicated you handle cardholder data (PCI)" : "",
		].filter(Boolean) as string[],
		actions: [
			"Use a validated PCI-compliant payment processor",
			"Complete SAQ and quarterly scans as required",
		],
	},
	{
		id: "ca-privacy",
		title: "California Consumer Privacy Act (CCPA/CPRA)",
		category: "Privacy",
		severity: "Required",
		description: "Applies to certain businesses handling CA residents' personal information and meeting thresholds.",
		source: [
			{ name: "CPPA – Regulations", url: "https://cppa.ca.gov/regulations/" },
		],
		applies: (p) => p.state === "CA" && Boolean(p.handlesPII),
		why: (p) => [
			p.state === "CA" ? "State is California" : "",
			p.handlesPII ? "You indicated you handle consumer personal data (PII)" : "",
		].filter(Boolean) as string[],
		actions: [
			"Publish a compliant privacy policy",
			"Provide opt-out for sale/sharing, honor consumer requests",
		],
	},
	{
		id: "state-sos-registration-ca",
		title: "Register with California Secretary of State",
		category: "Licensing",
		severity: "Required",
		description: "Most entities formed or operating in California must register and file statements of information.",
		source: [
			{ name: "CA SOS – Business Programs", url: "https://www.sos.ca.gov/business-programs" },
		],
		applies: byState("CA"),
		why: (p) => [
			p.state === "CA" ? "State is California" : "",
		].filter(Boolean) as string[],
		actions: [
			"Register your entity and file initial Statement of Information",
			"Maintain registered agent and timely biennial/annual filings",
		],
	},
	{
		id: "osha-posters",
		title: "OSHA and federal labor posters",
		category: "Employment",
		severity: "Required",
		description: "Employers must display required federal and state labor law posters in the workplace.",
		source: [
			{ name: "DOL – Workplace Posters", url: "https://www.dol.gov/general/topics/posters" },
		],
		applies: (p) => p.employees > 0 && Boolean(p.hasPhysicalLocation),
		why: (p) => [
			p.employees > 0 ? `Employees: ${p.employees}` : "",
			p.hasPhysicalLocation ? "You have a physical location" : "",
		].filter(Boolean) as string[],
		actions: [
			"Post required federal and state labor posters in a conspicuous location",
		],
	},
];

export function evaluate(profile: BusinessProfile) {
	const matched = rules.filter((r) => {
		try {
			return r.applies(profile);
		} catch (_e) {
			return false;
		}
	});
	return { matched, notice: [] } as const;
} 