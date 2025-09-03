export type BusinessProfile = {
	businessName: string;
	naicsCode?: string;
	industry?: string;
	state: string;
	city?: string;
	zip?: string;
	employees: number;
	revenueUSD?: number;
	isOnlineOnly?: boolean;
	handlesPHI?: boolean; // HIPAA
	handlesPCI?: boolean; // Cardholder data
	handlesPII?: boolean; // Consumer personal data
	hasPhysicalLocation?: boolean;
};

export type Rule = {
	id: string;
	title: string;
	category: "Licensing" | "Tax" | "Employment" | "Privacy" | "Safety" | "Environment" | "Reporting" | "Other";
	severity: "Required" | "Recommended";
	description: string;
	source?: { name: string; url: string }[];
	applies: (profile: BusinessProfile) => boolean;
	why?: (profile: BusinessProfile) => string[];
	actions: string[];
};

export type EvaluationResult = {
	matched: Rule[];
	notice: string[];
}; 