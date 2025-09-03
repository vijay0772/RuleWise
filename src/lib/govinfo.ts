export type GovInfoSearchParams = {
	q: string;
	collection?: string;
	pageSize?: number;
	offsetMark?: string;
};

export type GovInfoSearchItem = {
	packageId?: string;
	title?: string;
	collectionName?: string;
	collectionCode?: string;
	dateIssued?: string;
	lastModified?: string;
	resultLink?: string;
	download?: { pdfLink?: string };
};

export type GovInfoSearchData = {
	results?: GovInfoSearchItem[];
	offsetMark?: string;
	count?: number;
};

export type GovInfoSearchResponse = {
	ok?: boolean;
	status?: number;
	url?: string;
	body?: unknown;
	nextOffsetMark?: string;
	data?: GovInfoSearchData;
	error?: string;
};

export async function fetchGovInfo(params: GovInfoSearchParams): Promise<GovInfoSearchResponse> {
	const sp = new URLSearchParams();
	sp.set("q", params.q);
	if (params.collection) sp.set("collection", params.collection);
	if (params.pageSize != null) sp.set("pageSize", String(params.pageSize));
	if (params.offsetMark) sp.set("offsetMark", params.offsetMark);
	const res = await fetch(`/api/govinfo/search?${sp.toString()}`);
	return (await res.json()) as GovInfoSearchResponse;
} 