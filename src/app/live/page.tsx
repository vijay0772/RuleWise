"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchGovInfo, type GovInfoSearchResponse, type GovInfoSearchItem } from "@/lib/govinfo";

const COLLECTIONS = [
	{ code: "FR", name: "Federal Register" },
	{ code: "CFR", name: "Code of Federal Regulations" },
	{ code: "USCODE", name: "United States Code" },
];

export default function Live() {
	const [q, setQ] = useState<string>("");
	const [collection, setCollection] = useState<string>(COLLECTIONS[0].code);
	const [pageSize, setPageSize] = useState<number>(10);
	const [offsetMark, setOffsetMark] = useState<string | undefined>(undefined);
	const [loading, setLoading] = useState<boolean>(false);
	const [res, setRes] = useState<GovInfoSearchResponse | null>(null);

	useEffect(() => {
		const sp = new URLSearchParams(window.location.search);
		const q0 = sp.get("q") || "";
		const c0 = sp.get("collection") || COLLECTIONS[0].code;
		const ps0 = Number(sp.get("pageSize") || 10);
		setQ(q0);
		setCollection(c0);
		setPageSize(Number.isFinite(ps0) && ps0 > 0 ? ps0 : 10);
	}, []);

	async function runSearch(nextOffset?: string) {
		setLoading(true);
		try {
			const r = await fetchGovInfo({ q, collection, pageSize, offsetMark: nextOffset });
			setRes(r);
			setOffsetMark(r.nextOffsetMark || r.data?.offsetMark);
			const usp = new URLSearchParams({ q, collection, pageSize: String(pageSize) });
			history.replaceState(null, "", `/live?${usp.toString()}`);
		} catch (err) {
			const message = err instanceof Error ? err.message : "Request failed";
			setRes({ ok: false, error: message });
		} finally {
			setLoading(false);
		}
	}

	async function onSearch(e: React.FormEvent) {
		e.preventDefault();
		setOffsetMark(undefined);
		await runSearch(undefined);
	}

	async function onNextPage() {
		if (!offsetMark) return;
		await runSearch(offsetMark);
	}

	const results = useMemo(() => res?.data?.results ?? [], [res]);

	return (
		<div className="max-w-5xl mx-auto px-6 py-10">
			<h1 className="text-xl font-semibold mb-4">Live regulatory search (GovInfo)</h1>
			<form onSubmit={onSearch} className="flex flex-col sm:flex-row gap-3 mb-6">
				<input
					className="border border-neutral-300 rounded px-3 py-2 flex-1"
					placeholder="Search terms (e.g., HIPAA, OSHA, sales tax)"
					value={q}
					onChange={(e) => setQ(e.target.value)}
				/>
				<select className="border border-neutral-300 rounded px-3 py-2" value={collection} onChange={(e) => setCollection(e.target.value)}>
					{COLLECTIONS.map((c) => (
						<option key={c.code} value={c.code}>{c.name}</option>
					))}
				</select>
				<select className="border border-neutral-300 rounded px-3 py-2" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
					{[5,10,20,50].map((n) => (
						<option key={n} value={n}>{n}/page</option>
					))}
				</select>
				<button type="submit" className="px-4 py-2 bg-neutral-900 text-white rounded disabled:opacity-50" disabled={loading || !q.trim()}>
					{loading ? "Searching…" : "Search"}
				</button>
			</form>

			{res?.error && (
				<p className="text-sm text-red-700">Error: {res.error}</p>
			)}

			{results.length > 0 && (
				<>
					<ul className="grid gap-3">
						{results.map((p: GovInfoSearchItem, idx: number) => (
							<li key={p.packageId ?? idx} className="border border-neutral-200 rounded p-4">
								<div className="flex items-start justify-between gap-3">
									<div>
										<h3 className="font-medium">{p.title ?? p.packageId ?? "Untitled"}</h3>
										<p className="text-xs text-neutral-600 mt-1">{p.collectionName ?? p.collectionCode ?? collection} · {p.dateIssued ?? p.lastModified ?? ""}</p>
									</div>
									{p.packageId && (
										<a className="text-sm underline" target="_blank" rel="noreferrer" href={`https://api.govinfo.gov/packages/${encodeURIComponent(p.packageId)}?api_key=REDACTED`}>
											Open
										</a>
									)}
								</div>
							</li>
						))}
					</ul>
					<div className="flex items-center justify-end mt-4 gap-2">
						<button className="px-4 py-2 border border-neutral-300 rounded disabled:opacity-50" onClick={onNextPage} disabled={!offsetMark || loading}>Next</button>
					</div>
				</>
			)}

			{!loading && !res && (
				<p className="text-sm text-neutral-600">Enter a query and search one of the official collections to see recent items.</p>
			)}

			{res && results.length === 0 && (
				<p className="text-sm text-neutral-600">No results.</p>
			)}
		</div>
	);
} 