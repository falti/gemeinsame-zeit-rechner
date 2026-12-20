<script lang="ts">
	import type { Result } from './model';

	let { result, moveOutAge }: { result: Result; moveOutAge: number } = $props();

	const W = 600;
	const H = 360;
	const PAD = { top: 12, right: 8, bottom: 34, left: 0 };
	const Y_MAX = 8;

	const x = (age: number) => PAD.left + (age / result.endAge) * (W - PAD.left - PAD.right);
	const y = (h: number) => H - PAD.bottom - (h / Y_MAX) * (H - PAD.top - PAD.bottom);
	const base = H - PAD.bottom;

	function line(from: number, to: number) {
		const pts = result.points.filter((p) => p.age >= from - 1e-9 && p.age <= to + 1e-9);
		return pts.map((p) => `${x(p.age).toFixed(1)},${y(p.hours).toFixed(1)}`).join(' L');
	}
	function area(from: number, to: number) {
		if (to <= from) return '';
		return `M${x(from).toFixed(1)},${base} L${line(from, to)} L${x(to).toFixed(1)},${base} Z`;
	}

	const now = $derived(Math.min(result.childAge, result.endAge));
	const hatchFrom = $derived(Math.max(now, Math.min(moveOutAge, result.endAge)));
	const hoursAt = (age: number) =>
		result.points[Math.min(result.points.length - 1, Math.round(age / 0.05))].hours;

	const ticks = $derived.by(() => {
		const step = result.endAge > 70 ? 20 : 10;
		const out: number[] = [];
		for (let t = step; t < result.endAge - 2; t += step) {
			if (Math.abs(t - now) > result.endAge * 0.09) out.push(t);
		}
		return out;
	});

	const milestones = $derived(
		[
			{ age: 1.6, label: 'Kita' },
			{ age: 6.4, label: 'Schule' },
			{ age: moveOutAge, label: 'Auszug' }
		].filter((m) => m.age < result.endAge - 3 && (m.label === 'Auszug' || m.age < moveOutAge - 1))
	);
	const pct = $derived(Math.round(result.pastShare * 100));
</script>

<svg viewBox="0 0 {W} {H}" role="img" aria-label="Gemeinsame Stunden pro Tag nach Alter des Kindes">
	<defs>
		<pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
			<line x1="0" y1="0" x2="0" y2="7" class="hatch" />
		</pattern>
	</defs>

	{#each [2, 4, 6] as h (h)}
		<line class="grid" x1="0" x2={W} y1={y(h)} y2={y(h)} />
		<text class="axis" x={W - 4} y={y(h) - 6} text-anchor="end">
			{h}{h === 6 ? ' gemeinsame Std./Tag' : ''}
		</text>
	{/each}

	<path class="past" d={area(0, now)} />
	<path class="future" d={area(now, result.endAge)} />
	<path class="hatched" d={area(hatchFrom, result.endAge)} fill="url(#hatch)" />

	{#if now > 0}<path class="line past-line" d="M{line(0, now)}" />{/if}
	<path class="line future-line" d="M{line(now, result.endAge)}" />

	<line class="now" x1={x(now)} x2={x(now)} y1={PAD.top} y2={base} />
	<line class="baseline" x1="0" x2={W} y1={base} y2={base} />

	{#each milestones as m (m.label)}
		<line class="lead" x1={x(m.age) + 4} x2={x(m.age) + 12} y1={y(hoursAt(m.age)) - 6} y2={y(hoursAt(m.age)) - 6} />
		<text class="label" x={x(m.age) + 16} y={y(hoursAt(m.age)) - 2}>{m.label}</text>
	{/each}

	{#if pct >= 8 && x(now) > 70}
		<text class="share on-past" x={Math.min(x(now) / 2, x(moveOutAge) * 0.45)} y={base - 28} text-anchor="middle">{pct} %</text>
	{/if}
	{#if pct <= 92 && W - x(now) > 70}
		<text class="share" x={x(now) + Math.min(90, (W - x(now)) / 3)} y={base - 28} text-anchor="middle">
			{100 - pct} %
		</text>
	{/if}

	<text class="axis" x="2" y={H - 8}>0</text>
	<text class="axis strong" x={Math.min(Math.max(x(now), 60), W - 60)} y={H - 8} text-anchor="middle">
		{Math.round(now)} Jahre alt
	</text>
	{#each ticks as t (t)}
		<text class="axis" x={x(t)} y={H - 8} text-anchor="middle">{t}</text>
	{/each}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	text {
		font-family: var(--sans);
		fill: var(--muted);
	}
	.axis {
		font-size: 17px;
	}
	.axis.strong {
		fill: var(--ink);
		font-weight: 600;
	}
	.label {
		font-size: 18px;
		fill: var(--ink);
	}
	.share {
		font-size: 26px;
		font-weight: 700;
		fill: var(--ink);
	}
	.share.on-past {
		fill: var(--past-ink);
	}
	.grid {
		stroke: var(--rule);
	}
	.baseline {
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.lead {
		stroke: var(--ink);
	}
	.now {
		stroke: var(--ink);
		stroke-dasharray: 3 4;
	}
	.past {
		fill: var(--past);
	}
	.future {
		fill: var(--future);
	}
	.hatch {
		stroke: var(--bg);
		stroke-width: 5;
		opacity: 0.55;
	}
	.line {
		fill: none;
		stroke-width: 3;
		stroke-linejoin: round;
	}
	.past-line {
		stroke: var(--past-line);
	}
	.future-line {
		stroke: var(--future-line);
	}
</style>
