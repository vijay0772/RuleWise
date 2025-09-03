"use client";

import { useMemo, useState } from "react";
import { evaluate } from "@/lib/rules";
import type { BusinessProfile } from "@/lib/types";
import { fetchGovInfo, type GovInfoSearchItem } from "@/lib/govinfo";

const STATES = [
	"AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY",
];

const initialProfile: BusinessProfile = {
	businessName: "",
	state: "CA",
	city: "",
	zip: "",
	employees: 0,
	isOnlineOnly: false,
	handlesPHI: false,
	handlesPCI: false,
	handlesPII: false,
	hasPhysicalLocation: true,
};

function buildLiveUrl(q: string, collection = "FR", pageSize = 10) {
	const sp = new URLSearchParams({ q, collection, pageSize: String(pageSize) });
	return `/live?${sp.toString()}`;
}

export default function Home() {
	const [step, setStep] = useState<number>(0);
	const [profile, setProfile] = useState<BusinessProfile>(initialProfile);
	const [submitted, setSubmitted] = useState<boolean>(false);
	const [openRelatedId, setOpenRelatedId] = useState<string | null>(null);
	const [related, setRelated] = useState<Record<string, GovInfoSearchItem[]>>({});
	const [loadingRelated, setLoadingRelated] = useState<Record<string, boolean>>({});

	const { matched } = useMemo(() => evaluate(profile), [profile]);

	function update<K extends keyof BusinessProfile>(key: K, value: BusinessProfile[K]) {
		setProfile((prev) => ({ ...prev, [key]: value }));
	}

	function reset() {
		setProfile(initialProfile);
		setStep(0);
		setSubmitted(false);
	}

	async function toggleRelated(ruleId: string, title: string) {
		const currentlyOpen = openRelatedId === ruleId ? null : ruleId;
		setOpenRelatedId(currentlyOpen);
		if (currentlyOpen && !related[currentlyOpen]) {
			setLoadingRelated((s) => ({ ...s, [currentlyOpen]: true }));
			try {
				const res = await fetchGovInfo({ q: title, collection: "FR", pageSize: 2 });
				const items = res.data?.results ?? [];
				setRelated((r) => ({ ...r, [currentlyOpen]: items }));
			} finally {
				setLoadingRelated((s) => ({ ...s, [currentlyOpen!]: false }));
			}
		}
	}

	return (
		<div className="font-sans min-h-screen bg-white text-neutral-900">
			<header className="border-b border-neutral-200">
				<div className="max-w-5xl mx-auto px-6 py-6 flex items-center justify-between">
					<div className="flex items-center gap-3">
						<span aria-hidden className="text-2xl">⚖️</span>
						<h1 className="text-xl font-semibold tracking-tight">RuleWise</h1>
					</div>
					<p className="text-sm text-neutral-600">Know your obligations. Act with confidence.</p>
				</div>
			</header>

			<main className="max-w-5xl mx-auto px-6 py-10 grid gap-6">
				<section className="rounded-lg border border-neutral-200 p-6">
					<h2 className="text-lg font-semibold mb-2">Business profile</h2>
					<p className="text-sm text-neutral-600 mb-4">We use this to determine which rules likely apply. No data leaves your browser.</p>

					{submitted ? (
						<div className="grid gap-6">
							<div className="flex items-center justify-between">
								<h3 className="text-base font-semibold">Your tailored checklist</h3>
								<div className="flex gap-2">
									<button className="px-3 py-2 border border-neutral-300 rounded" onClick={reset}>Start over</button>
									<button className="px-3 py-2 border border-neutral-300 rounded" onClick={() => window.print()}>Print</button>
								</div>
							</div>
							<ul className="grid gap-4">
								{matched.map((r) => (
									<li key={r.id} className="border border-neutral-200 rounded p-4">
										<div className="flex items-center justify-between">
											<div className="flex items-center gap-2">
												<span className="text-xs px-2 py-1 rounded-full border border-neutral-300">{r.category}</span>
												<span className="text-xs px-2 py-1 rounded-full bg-neutral-900 text-white">{r.severity}</span>
											</div>
											<div className="flex items-center gap-3">
												<a className="text-xs underline" href={buildLiveUrl(r.title, "FR", 10)} target="_blank" rel="noreferrer">Search GovInfo</a>
												<button className="text-xs underline" onClick={() => toggleRelated(r.id, r.title)}>
													{openRelatedId === r.id ? "Hide updates" : "Related updates"}
												</button>
											</div>
										</div>
										<h4 className="mt-2 font-medium">{r.title}</h4>
										<p className="text-sm text-neutral-700 mt-1">{r.description}</p>
										{r.why && (
											<ul className="text-xs text-neutral-700 mt-2 list-disc list-inside">
												{r.why(profile).map((w, idx) => (
													<li key={idx}>Why: {w}</li>
												))}
											</ul>
										)}
										{openRelatedId === r.id && (
											<div className="mt-3 rounded border border-neutral-200 p-3">
												<p className="text-xs font-medium">Related updates</p>
												{loadingRelated[r.id] && <p className="text-xs text-neutral-600 mt-1">Loading…</p>}
												{!loadingRelated[r.id] && (related[r.id]?.length ? (
													<ul className="text-xs list-disc list-inside">
														{(related[r.id] || []).map((item: GovInfoSearchItem, i: number) => (
															<li key={i}>
																<a className="underline" href={item.resultLink ?? item.download?.pdfLink ?? "#"} target="_blank" rel="noreferrer">
																	{item.title ?? item.packageId}
																</a>
															</li>
														))}
													</ul>
												) : (
													<p className="text-xs text-neutral-600 mt-1">No recent items.</p>
												))}
											</div>
										)}
										<ul className="list-disc list-inside text-sm mt-2">
											{r.actions.map((a, idx) => (
												<li key={idx}>{a}</li>
											))}
										</ul>
										{r.source && r.source.length > 0 && (
											<p className="text-xs text-neutral-600 mt-2">Sources: {r.source.map((s, i) => (
												<a key={i} href={s.url} target="_blank" rel="noreferrer" className="underline hover:no-underline">{s.name}{i < (r.source?.length ?? 0) - 1 ? ", " : ""}</a>
											))}</p>
										)}
									</li>
								))}
							</ul>

							{matched.length === 0 && (
								<p className="text-sm text-neutral-700">No rules matched yet. Adjust your inputs to see applicable items.</p>
							)}
						</div>
					) : (
						<div className="grid gap-6">
							{step === 0 && (
								<div className="grid sm:grid-cols-2 gap-4">
									<label className="grid gap-1">
										<span className="text-sm font-medium">Business name</span>
										<input value={profile.businessName} onChange={(e) => update("businessName", e.target.value)} className="border border-neutral-300 rounded px-3 py-2" placeholder="Acme LLC" />
									</label>
									<label className="grid gap-1">
										<span className="text-sm font-medium">State</span>
										<select value={profile.state} onChange={(e) => update("state", e.target.value)} className="border border-neutral-300 rounded px-3 py-2">
											{STATES.map((s) => (
												<option key={s} value={s}>{s}</option>
											))}
										</select>
									</label>
									<label className="grid gap-1">
										<span className="text-sm font-medium">City</span>
										<input value={profile.city ?? ""} onChange={(e) => update("city", e.target.value)} className="border border-neutral-300 rounded px-3 py-2" placeholder="San Jose" />
									</label>
									<label className="grid gap-1">
										<span className="text-sm font-medium">ZIP code</span>
										<input value={profile.zip ?? ""} onChange={(e) => update("zip", e.target.value)} className="border border-neutral-300 rounded px-3 py-2" placeholder="95050" />
									</label>
								</div>
							)}

							{step === 1 && (
								<div className="grid sm:grid-cols-3 gap-4">
									<label className="grid gap-1">
										<span className="text-sm font-medium">Employees</span>
										<input type="number" min={0} value={profile.employees} onChange={(e) => update("employees", Number(e.target.value || 0))} className="border border-neutral-300 rounded px-3 py-2" />
									</label>
									<label className="flex items-center gap-2">
										<input type="checkbox" checked={!!profile.hasPhysicalLocation} onChange={(e) => update("hasPhysicalLocation", e.target.checked)} />
										<span className="text-sm">Physical location</span>
									</label>
									<label className="flex items-center gap-2">
										<input type="checkbox" checked={!!profile.isOnlineOnly} onChange={(e) => update("isOnlineOnly", e.target.checked)} />
										<span className="text-sm">Online only</span>
									</label>
								</div>
							)}

							{step === 2 && (
								<div className="grid sm:grid-cols-3 gap-4">
									<label className="flex items-center gap-2">
										<input type="checkbox" checked={!!profile.handlesPCI} onChange={(e) => update("handlesPCI", e.target.checked)} />
										<span className="text-sm">Cardholder data (PCI)</span>
									</label>
									<label className="flex items-center gap-2">
										<input type="checkbox" checked={!!profile.handlesPII} onChange={(e) => update("handlesPII", e.target.checked)} />
										<span className="text-sm">Consumer personal data (PII)</span>
									</label>
									<label className="flex items-center gap-2">
										<input type="checkbox" checked={!!profile.handlesPHI} onChange={(e) => update("handlesPHI", e.target.checked)} />
										<span className="text-sm">Health information (PHI)</span>
									</label>
								</div>
							)}

							<div className="flex items-center justify-between">
								<div className="text-sm text-neutral-600">Step {step + 1} of 3</div>
								<div className="flex gap-2">
									<button className="px-3 py-2 border border-neutral-300 rounded disabled:opacity-50" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>Back</button>
									{step < 2 ? (
										<button className="px-3 py-2 bg-neutral-900 text-white rounded" onClick={() => setStep((s) => Math.min(2, s + 1))}>Next</button>
									) : (
										<button className="px-3 py-2 bg-neutral-900 text-white rounded" onClick={() => setSubmitted(true)}>See results</button>
									)}
								</div>
							</div>
						</div>
					)}
				</section>

				<section className="rounded-lg border border-neutral-200 p-6">
					<h2 className="text-lg font-semibold mb-2">Disclaimer</h2>
					<p className="text-sm text-neutral-700">This tool is for informational purposes and not legal advice. Regulations vary by jurisdiction and may change. Consult qualified counsel for legal advice.</p>
				</section>
			</main>
		</div>
	);
}
