<script lang="ts">
	import Chart from '#lib/Chart.svelte';
	import { calculate, DEFAULTS, type Settings } from '#lib/model.ts';

	type Mode = 'child' | 'parents';

	const year = new Date().getFullYear();

	let mode = $state<Mode>('child');
	// Geburtsjahre je Ansicht: [Elternteil, Kind]
	let years = $state({ child: { parent: 1976, kid: 2013 }, parents: { parent: 1950, kid: 1980 } });
	let settings = $state<Settings>({ ...DEFAULTS });
	let showSettings = $state(false);

	const current = $derived(years[mode]);
	const valid = $derived(
		current.kid <= year &&
			current.parent >= year - 115 &&
			current.kid - current.parent >= 13 &&
			current.kid - current.parent <= 70
	);
	const result = $derived(calculate(current.parent, current.kid, year, settings));

	const pct = $derived(Math.round(result.pastShare * 100));
	const nf = new Intl.NumberFormat('de-DE');

	function hoursText(h: number) {
		if (h >= 10_000) return `${nf.format(Math.round(h / 1000))} Tsd.`;
		if (h >= 1000) return nf.format(Math.round(h / 100) * 100);
		return nf.format(Math.round(h / 10) * 10);
	}
	const daysText = $derived(nf.format(Math.round(result.remainingHours / 24)));
</script>

<svelte:head>
	<title>Wie viel gemeinsame Zeit bleibt?</title>
</svelte:head>

<main>
	<header>
		<h1>Wie viel gemeinsame Zeit bleibt?</h1>
		<p class="lede">
			Die meisten Stunden mit unseren Kindern und Eltern verbringen wir, solange wir unter einem Dach
			leben. Der Rechner schätzt, wie viel davon schon hinter Ihnen liegt.
		</p>
	</header>

	<div class="tabs" role="tablist" aria-label="Ansicht">
		<button role="tab" aria-selected={mode === 'child'} onclick={() => (mode = 'child')}>
			mich und mein Kind
		</button>
		<button role="tab" aria-selected={mode === 'parents'} onclick={() => (mode = 'parents')}>
			meine Eltern und mich
		</button>
	</div>

	<div class="inputs">
		<label>
			<span>Wann sind Sie geboren?</span>
			{#if mode === 'child'}
				<input type="number" inputmode="numeric" min={year - 115} max={year} bind:value={years.child.parent} />
			{:else}
				<input type="number" inputmode="numeric" min={year - 115} max={year} bind:value={years.parents.kid} />
			{/if}
		</label>
		<label>
			<span>{mode === 'child' ? 'Wann ist Ihr Kind geboren?' : 'Wann ist Ihr Elternteil geboren?'}</span>
			{#if mode === 'child'}
				<input type="number" inputmode="numeric" min={year - 115} max={year} bind:value={years.child.kid} />
			{:else}
				<input type="number" inputmode="numeric" min={year - 115} max={year} bind:value={years.parents.parent} />
			{/if}
		</label>
	</div>

	{#if valid}
		<Chart {result} moveOutAge={settings.moveOutAge} />

		<p class="assumption">
			Annahme: {settings.hoursPerWeek} Std. pro Woche nach dem Auszug
			<button class="adjust" aria-expanded={showSettings} onclick={() => (showSettings = !showSettings)}>
				{showSettings ? 'Schließen' : 'Anpassen'}
			</button>
		</p>

		{#if showSettings}
			<section class="settings">
				<label>
					<span>Gemeinsame Zeit nach dem Auszug <b>{settings.hoursPerWeek} Std./Woche</b></span>
					<input type="range" min="0" max="30" step="1" bind:value={settings.hoursPerWeek} />
				</label>
				<label>
					<span>Auszug mit <b>{settings.moveOutAge} Jahren</b></span>
					<input type="range" min="16" max="35" step="1" bind:value={settings.moveOutAge} />
				</label>
				<label>
					<span>
						Lebenserwartung {mode === 'child' ? '(Sie)' : '(Elternteil)'}
						<b>{result.parentDeathAge} Jahre</b>
						{#if settings.parentDeathAge === null}<i>statistisch geschätzt</i>{/if}
					</span>
					<input
						type="range"
						min={Math.max(60, result.parentAge + 1)}
						max="105"
						step="1"
						value={result.parentDeathAge}
						oninput={(e) => (settings.parentDeathAge = +e.currentTarget.value)}
					/>
				</label>
				<button class="reset" onclick={() => (settings = { ...DEFAULTS })}>
					Zurücksetzen
				</button>
			</section>
		{/if}

		<p class="result" aria-live="polite">
			<span class="badge">{pct} %</span> der gemeinsamen Zeit sind bereits vorbei.
			{#if result.remainingHours >= 1}
				Ihnen bleiben noch etwa <strong>{hoursText(result.remainingHours)} Stunden</strong>
				({daysText} Tage).
			{/if}
		</p>
	{:else}
		<p class="result">
			Bitte prüfen Sie die Geburtsjahre: Das Kind muss zwischen 13 und 70 Jahre jünger sein als der
			Elternteil und darf nicht in der Zukunft geboren sein.
		</p>
	{/if}

	<footer>
		Vereinfachtes Modell mit groben Schätzwerten für gemeinsame Stunden pro Tag und Lebenserwartung –
		keine amtliche Statistik. Gerechnet wird mit ganzen Jahren.
	</footer>
</main>

<style>
	:global(:root) {
		--bg: #faf7f2;
		--ink: #1d1b19;
		--muted: #6f6a63;
		--rule: #d9d3c9;
		--card: #fff;
		--past: #f2b8a0;
		--past-line: #d8572a;
		--past-ink: #7a2a0d;
		--future: #b9d6d2;
		--future-line: #2f7f78;
		--sans: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
		--serif: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
		color-scheme: light dark;
	}
	@media (prefers-color-scheme: dark) {
		:global(:root) {
			--bg: #171614;
			--ink: #f1ede6;
			--muted: #a39d94;
			--rule: #3a3733;
			--card: #211f1c;
			--past: #8a4a33;
			--past-line: #f0875f;
			--past-ink: #ffe3d6;
			--future: #2b524e;
			--future-line: #6fc0b7;
		}
	}
	:global(body) {
		margin: 0;
		background: var(--bg);
		color: var(--ink);
		font-family: var(--sans);
	}
	main {
		max-width: 620px;
		margin: 0 auto;
		padding: 2rem 1.1rem 3rem;
	}
	h1 {
		font-family: var(--serif);
		font-size: clamp(1.7rem, 6vw, 2.4rem);
		line-height: 1.15;
		margin: 0 0 0.6rem;
		text-wrap: balance;
	}
	.lede {
		margin: 0 0 1.6rem;
		color: var(--muted);
		line-height: 1.5;
	}
	.tabs {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 4px;
		padding: 4px;
		border-radius: 10px;
		background: color-mix(in srgb, var(--ink) 8%, transparent);
	}
	.tabs button {
		font: inherit;
		padding: 0.55rem 0.4rem;
		border: 0;
		border-radius: 7px;
		background: transparent;
		color: var(--muted);
		cursor: pointer;
	}
	.tabs button[aria-selected='true'] {
		background: var(--card);
		color: var(--ink);
		font-weight: 600;
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.15);
	}
	.inputs {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		margin: 1.6rem 0 2rem;
	}
	.inputs label {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: space-between;
		gap: 0.7rem;
		text-align: center;
		font-weight: 700;
		line-height: 1.25;
	}
	.inputs input {
		width: min(100%, 9rem);
		box-sizing: border-box;
		padding: 0.5rem 0.2rem;
		font: 700 2rem var(--sans);
		font-variant-numeric: tabular-nums;
		text-align: center;
		color: var(--ink);
		background: var(--card);
		border: 1px solid var(--rule);
		border-radius: 10px;
	}
	.inputs input:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--future-line);
		outline-offset: 2px;
	}
	.assumption {
		margin: 0.9rem 0 1.2rem;
		text-align: center;
		color: var(--muted);
		font-size: 0.95rem;
	}
	.adjust,
	.reset {
		font: inherit;
		font-weight: 600;
		border: 0;
		border-radius: 6px;
		padding: 0.25rem 0.6rem;
		margin-left: 0.3rem;
		background: var(--ink);
		color: var(--bg);
		cursor: pointer;
	}
	.settings {
		display: grid;
		gap: 1rem;
		padding: 1rem;
		margin-bottom: 1.2rem;
		border: 1px solid var(--rule);
		border-radius: 10px;
		background: var(--card);
	}
	.settings label {
		display: grid;
		gap: 0.3rem;
	}
	.settings b {
		float: right;
		font-variant-numeric: tabular-nums;
	}
	.settings i {
		display: block;
		font-size: 0.85rem;
		color: var(--muted);
	}
	.settings input {
		width: 100%;
		accent-color: var(--future-line);
	}
	.reset {
		margin: 0;
		justify-self: start;
		background: transparent;
		color: var(--ink);
		border: 1px solid var(--rule);
		font-weight: 500;
	}
	.result {
		margin: 0;
		padding: 1rem 1.1rem;
		border: 1px solid var(--rule);
		border-radius: 10px;
		background: var(--card);
		text-align: center;
		font-size: 1.1rem;
		font-weight: 600;
		line-height: 1.55;
		text-wrap: balance;
	}
	.badge {
		display: inline-block;
		padding: 0 0.45rem;
		border-radius: 5px;
		background: var(--past);
		color: var(--past-ink);
		font-size: 1.25rem;
		font-weight: 800;
	}
	footer {
		margin-top: 1.4rem;
		font-size: 0.82rem;
		line-height: 1.45;
		color: var(--muted);
		text-align: center;
	}
</style>
