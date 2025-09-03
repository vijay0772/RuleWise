import { NextRequest, NextResponse } from "next/server";

const GOVINFO_BASE = "https://api.govinfo.gov";

export const revalidate = 21600; // 6 hours ISR-like caching for this route

type GovInfoSearchRequestBody = {
	query: string;
	collection?: string;
	pageSize?: number;
	offsetMark: string;
};

function normalizeQuery(q: string, collection?: string | null) {
	const base = (q || "").trim();
	if (!collection) return base;
	// If user already included a collection: filter, don't duplicate
	if (/\bcollection:\s*\w+/i.test(base)) return base;
	return base.length > 0 ? `(${base}) collection:${collection}` : `collection:${collection}`;
}


function buildBody(input: {
	q: string;
	collection?: string | null;
	offsetMark?: string | null;
	pageSize?: string | null;
}): GovInfoSearchRequestBody {
	const query = normalizeQuery(input.q, input.collection);
	const body: GovInfoSearchRequestBody = { query, offsetMark: "*" };
	if (input.collection) body.collection = input.collection;
	if (input.pageSize) body.pageSize = Number(input.pageSize);
	// GovInfo requires offsetMark; '*' for first page
	body.offsetMark = input.offsetMark && input.offsetMark.length > 0 ? input.offsetMark : "*";
	return body;
}

async function searchGovInfo({ apiKey, body }: { apiKey: string; body: GovInfoSearchRequestBody }) {
	const url = new URL(`${GOVINFO_BASE}/search`);
	url.searchParams.set("api_key", apiKey);
	const res = await fetch(url.toString(), {
		method: "POST",
		headers: { "Content-Type": "application/json", Accept: "application/json" },
		body: JSON.stringify(body),
		next: { revalidate },
	});
	const data = await res.json().catch(() => null);
	return { res, data, url: url.toString(), body } as const;
}

export async function GET(request: NextRequest) {
	const apiKey = process.env.GOVINFO_API_KEY;
	if (!apiKey) {
		return NextResponse.json({ error: "Server misconfigured: GOVINFO_API_KEY missing" }, { status: 500 });
	}
	const sp = request.nextUrl.searchParams;
	const q = sp.get("q") ?? sp.get("query") ?? "";
	if (!q) {
		return NextResponse.json({ error: "Missing required query parameter 'q'" }, { status: 400 });
	}
	const collection = sp.get("collection");
	const offsetMark = sp.get("offsetMark") ?? "*";
	const pageSize = sp.get("pageSize") ?? sp.get("page_size");

	try {
		const { res, data, url, body } = await searchGovInfo({ apiKey, body: buildBody({ q, collection, offsetMark, pageSize }) });
		return NextResponse.json({ ok: res.ok, status: res.status, url, body, nextOffsetMark: data?.offsetMark, data }, {
			headers: { "Cache-Control": `public, max-age=300, s-maxage=${revalidate}` },
			status: res.ok ? 200 : res.status,
		});
	} catch (e: unknown) {
		const message = e instanceof Error ? e.message : "Upstream error";
		return NextResponse.json({ error: message }, { status: 502 });
	}
}

export async function POST(request: NextRequest) {
	const apiKey = process.env.GOVINFO_API_KEY;
	if (!apiKey) {
		return NextResponse.json({ error: "Server misconfigured: GOVINFO_API_KEY missing" }, { status: 500 });
	}
	let payload: unknown = null;
	try {
		payload = await request.json();
	} catch (_e) {
		payload = null;
	}
	const obj = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
	const q = String(obj.q ?? obj.query ?? "");
	if (!q) {
		return NextResponse.json({ error: "Missing 'q' (or 'query') in JSON body" }, { status: 400 });
	}
	const collection = typeof obj.collection === "string" ? obj.collection : null;
	const offsetMark = typeof obj.offsetMark === "string" ? obj.offsetMark : "*";
	const pageSize = obj.pageSize != null ? String(obj.pageSize as string | number) : null;

	try {
		const { res, data, url, body } = await searchGovInfo({ apiKey, body: buildBody({ q, collection, offsetMark, pageSize }) });
		return NextResponse.json({ ok: res.ok, status: res.status, url, body, nextOffsetMark: data?.offsetMark, data }, {
			headers: { "Cache-Control": `public, max-age=300, s-maxage=${revalidate}` },
			status: res.ok ? 200 : res.status,
		});
	} catch (e: unknown) {
		const message = e instanceof Error ? e.message : "Upstream error";
		return NextResponse.json({ error: message }, { status: 502 });
	}
} 