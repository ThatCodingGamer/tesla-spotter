import React, { useState, useMemo } from "react"; import { Button } from "@/components/ui/button"; import { Card, CardContent } from "@/components/ui/card"; import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

// Simple Tesla-spotting analyzer // - Tap the button when you see a Tesla // - Computes inter-arrival gaps, rolling stats, and a clustering heuristic

export default function TeslaIntervalApp() { const [timestamps, setTimestamps] = useState([]); // ms since epoch

const addSighting = () => { setTimestamps((prev) => [...prev, Date.now()]); };

const intervals = useMemo(() => { if (timestamps.length < 2) return []; const out = []; for (let i = 1; i < timestamps.length; i++) { out.push((timestamps[i] - timestamps[i - 1]) / 1000); // seconds } return out; }, [timestamps]);

const stats = useMemo(() => { if (intervals.length === 0) return null; const n = intervals.length; const mean = intervals.reduce((a, b) => a + b, 0) / n; const variance = intervals.reduce((a, b) => a + (b - mean) ** 2, 0) / n; const std = Math.sqrt(variance); const cv = std / mean; // Coefficient of Variation

// Rolling average of last k intervals
const k = Math.min(5, n);
const rollingAvg = intervals.slice(-k).reduce((a, b) => a + b, 0) / k;

// Heuristic interpretation
// For a Poisson (random) process, CV ~ 1.
let interpretation = "Inconclusive (need more data)";
if (n >= 10) {
  if (cv > 1.2) interpretation = "Likely clustered (bursts + gaps)";
  else if (cv < 0.8) interpretation = "More regular than random";
  else interpretation = "Consistent with random (Poisson-like)";
}

return { n, mean, std, cv, rollingAvg, interpretation };

}, [intervals]);

const chartData = intervals.map((v, i) => ({ index: i + 1, seconds: v }));

const reset = () => setTimestamps([]);

const exportCSV = () => { const rows = [ ["sighting_index", "timestamp_ms"], ...timestamps.map((t, i) => [i + 1, t]), ]; const csv = rows.map((r) => r.join(",")).join("\n"); const blob = new Blob([csv], { type: "text/csv" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "tesla_sightings.csv"; a.click(); URL.revokeObjectURL(url); };

return ( <div className="min-h-screen p-6 bg-slate-50"> <div className="max-w-4xl mx-auto grid gap-6"> <h1 className="text-3xl font-semibold">Tesla Spotting Interval Analyzer</h1>

<Card className="rounded-2xl shadow-sm">
      <CardContent className="p-6 flex flex-col gap-4">
        <div className="flex gap-3 flex-wrap">
          <Button onClick={addSighting} className="text-lg">Saw a Tesla</Button>
          <Button variant="secondary" onClick={reset}>Reset</Button>
          <Button variant="outline" onClick={exportCSV}>Export CSV</Button>
        </div>
        <p className="text-sm text-slate-600">
          Tap the button each time you see a Tesla while traveling at roughly constant speed.
        </p>
      </CardContent>
    </Card>

    <div className="grid md:grid-cols-2 gap-6">
      <Card className="rounded-2xl shadow-sm">
        <CardContent className="p-6">
          <h2 className="text-xl font-medium mb-2">Stats</h2>
          {stats ? (
            <ul className="space-y-1 text-sm">
              <li>Intervals recorded: <strong>{stats.n}</strong></li>
              <li>Mean gap: <strong>{stats.mean.toFixed(2)} s</strong></li>
              <li>Std dev: <strong>{stats.std.toFixed(2)} s</strong></li>
              <li>CV (std/mean): <strong>{stats.cv.toFixed(2)}</strong></li>
              <li>Rolling avg (last {Math.min(5, stats.n)}): <strong>{stats.rollingAvg.toFixed(2)} s</strong></li>
              <li className="pt-2">Interpretation: <strong>{stats.interpretation}</strong></li>
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Add at least two sightings to see stats.</p>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm">
        <CardContent className="p-6">
          <h2 className="text-xl font-medium mb-2">Gap Timeline</h2>
          {intervals.length ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <XAxis dataKey="index" label={{ value: "Interval #", position: "insideBottom", offset: -5 }} />
                  <YAxis label={{ value: "Seconds", angle: -90, position: "insideLeft" }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="seconds" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No intervals yet.</p>
          )}
        </CardContent>
      </Card>
    </div>

    <Card className="rounded-2xl shadow-sm">
      <CardContent className="p-6">
        <h2 className="text-xl font-medium mb-2">How to interpret</h2>
        <p className="text-sm text-slate-600">
          If Teslas appear randomly along the road (a Poisson process), the gaps between sightings
          should have a coefficient of variation (CV) near 1. CV much greater than 1 suggests
          clustering (groups followed by long gaps). CV much less than 1 suggests regular spacing.
          Try to collect 20–30+ sightings for a clearer signal.
        </p>
      </CardContent>
    </Card>
  </div>
</div>

); }
