import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { 
  BarChart2, 
  PieChart as PieIcon, 
  Sparkles, 
  TrendingUp, 
  Hash, 
  Languages, 
  Bookmark,
  Calendar
} from 'lucide-react';
import { HistoryItem } from '../types';

interface StatsDashboardProps {
  history: HistoryItem[];
}

function AnimatedCounter({ value, duration = 800 }: { value: number; duration?: number }) {
  const [displayValue, setDisplayValue] = useState(0);
  const previousValueRef = useRef(0);

  useEffect(() => {
    let animationFrameId: number;
    let startTimestamp: number | null = null;
    const startValue = previousValueRef.current;
    const endValue = value;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const currentValue = Math.floor(progress * (endValue - startValue) + startValue);
      
      setDisplayValue(currentValue);

      if (progress < 1) {
        animationFrameId = window.requestAnimationFrame(step);
      } else {
        previousValueRef.current = endValue;
      }
    };

    animationFrameId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [value, duration]);

  return <>{displayValue.toLocaleString()}</>;
}

export default function StatsDashboard({ history }: StatsDashboardProps) {
  const barChartRef = useRef<SVGSVGElement | null>(null);
  const donutChartRef = useRef<SVGSVGElement | null>(null);

  // Computed Quick Stats
  const totalTranslations = history.length;
  const totalCharacters = history.reduce((sum, item) => sum + item.text.length, 0);
  const avgCharacters = totalTranslations > 0 ? Math.round(totalCharacters / totalTranslations) : 0;

  // Find overall top target language
  const targetCounts = history.reduce((acc, item) => {
    acc[item.targetLangName] = (acc[item.targetLangName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topTargetLanguage = Object.entries(targetCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None';

  // State to handle resize rendering
  const [dimensions, setDimensions] = useState({ width: 400, height: 250 });

  useEffect(() => {
    function handleResize() {
      // Basic responsive limits
      const isMobile = window.innerWidth < 640;
      setDimensions({
        width: isMobile ? 320 : 450,
        height: 250
      });
    }
    
    window.addEventListener('resize', handleResize);
    handleResize(); // trigger initially
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Set up D3 Bar Chart for Target Language frequency
  useEffect(() => {
    if (!barChartRef.current || history.length === 0) return;

    // Clear previous SVG contents
    d3.select(barChartRef.current).selectAll('*').remove();

    // Prepare data
    const sortedTargets = Object.entries(targetCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5); // top 5

    // Margin & Canvas Setup
    const margin = { top: 20, right: 20, bottom: 40, left: 90 };
    const width = dimensions.width - margin.left - margin.right;
    const height = dimensions.height - margin.top - margin.bottom;

    const svg = d3.select(barChartRef.current)
      .attr('width', dimensions.width)
      .attr('height', dimensions.height)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // X Scale (Linear for counts)
    const maxCount = d3.max(sortedTargets, d => d.count) || 1;
    const xScale = d3.scaleLinear()
      .domain([0, maxCount])
      .range([0, width]);

    // Y Scale (Band for language names)
    const yScale = d3.scaleBand()
      .domain(sortedTargets.map(d => d.name))
      .range([0, height])
      .padding(0.25);

    // Grid lines
    svg.append('g')
      .attr('class', 'grid-lines text-slate-100 dark:text-slate-700/50')
      .attr('transform', `translate(0,${height})`)
      .call(
        d3.axisBottom(xScale)
          .tickSize(-height)
          .tickFormat(() => '')
      );

    // Color gradient / Scale
    const colorScale = d3.scaleLinear<string>()
      .domain([0, sortedTargets.length - 1])
      .range(['#3b82f6', '#818cf8']); // Blue-indigo gradient feel

    // Draw Bars with staggered exit/enter transitions
    svg.selectAll('.bar')
      .data(sortedTargets)
      .enter()
      .append('rect')
      .attr('class', 'bar fill-blue-500 dark:fill-blue-400 rx-md')
      .attr('x', 0)
      .attr('y', d => yScale(d.name) ?? 0)
      .attr('height', yScale.bandwidth())
      .attr('fill', (d, i) => colorScale(i))
      .attr('rx', 6) // Smooth rounded corners
      .attr('ry', 6)
      .attr('width', 0) // Explicitly set initial width to 0 for a correct reveal
      .transition()
      .duration(850)
      .delay((d, i) => i * 120) // Staggered delay per bar item
      .attr('width', d => xScale(d.count));

    // Value Labels on inside/right of the bars with staggered reveal
    svg.selectAll('.bar-label')
      .data(sortedTargets)
      .enter()
      .append('text')
      .attr('class', 'bar-label fill-slate-700 dark:fill-slate-300 font-bold text-xs')
      .attr('x', 0)
      .attr('y', d => (yScale(d.name) ?? 0) + yScale.bandwidth() / 2 + 4)
      .style('opacity', 0)
      .text(d => d.count)
      .transition()
      .duration(850)
      .delay((d, i) => i * 120 + 200) // Delay relative to the bar growth
      .attr('x', d => xScale(d.count) + 5)
      .style('opacity', 1);

    // Draw X Axis (Ticks)
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(xScale).ticks(maxCount < 5 ? maxCount : 5).tickFormat(d3.format('d')))
      .selectAll('text')
      .attr('class', 'fill-slate-400 dark:fill-slate-500 text-[10px] font-semibold');

    // Draw Y Axis
    svg.append('g')
      .call(d3.axisLeft(yScale))
      .selectAll('text')
      .attr('class', 'fill-slate-600 dark:fill-slate-300 font-semibold text-[11px]');

    // Remove axis lines to keep look clean
    svg.selectAll('.domain').remove();
    svg.selectAll('.tick line').attr('stroke', 'currentColor').attr('opacity', 0.15);

  }, [history, dimensions, targetCounts]);

  // Set up D3 Donut Chart for Source Languages (Auto match vs manual select)
  useEffect(() => {
    if (!donutChartRef.current || history.length === 0) return;

    d3.select(donutChartRef.current).selectAll('*').remove();

    // Group source languages
    const sourceCounts = history.reduce((acc, item) => {
      acc[item.sourceLangName] = (acc[item.sourceLangName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const pieData = Object.entries(sourceCounts).map(([name, value]) => ({ name, value }));

    const width = dimensions.width;
    const height = dimensions.height;
    const radius = Math.min(width, height) / 2 - 20;

    const svg = d3.select(donutChartRef.current)
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2}, ${height / 2})`);

    // Color theme
    const color = d3.scaleOrdinal<string>()
      .domain(pieData.map(d => d.name))
      .range(['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#a855f7']);

    const pie = d3.pie<{ name: string; value: number }>()
      .value(d => d.value)
      .sort(null);

    const arc = d3.arc<d3.PieArcDatum<{ name: string; value: number }>>()
      .innerRadius(radius * 0.55) // Donut cutout size
      .outerRadius(radius);

    const hoverArc = d3.arc<d3.PieArcDatum<{ name: string; value: number }>>()
      .innerRadius(radius * 0.55)
      .outerRadius(radius + 5);

    // Draw slices
    const path = svg.selectAll('path')
      .data(pie(pieData))
      .enter()
      .append('path')
      .attr('d', arc)
      .attr('fill', d => color(d.data.name))
      .attr('stroke', 'transparent')
      .style('stroke-width', '2px')
      .style('cursor', 'pointer');

    // Add clean tooltip effects
    path.on('mouseover', function (event, d) {
      d3.select(this)
        .transition()
        .duration(200)
        .attr('d', hoverArc);
      
      // Dynamic center text
      svg.select('.center-label').text(d.data.name);
      svg.select('.center-val').text(`${Math.round((d.data.value / totalTranslations) * 100)}%`);
    })
    .on('mouseout', function () {
      d3.select(this)
        .transition()
        .duration(200)
        .attr('d', arc);
      
      svg.select('.center-label').text('Source distribution');
      svg.select('.center-val').text(`${totalTranslations} items`);
    });

    // Animate insertion paths with staggered delays
    path.transition()
      .duration(850)
      .delay((d, i) => i * 140) // Beautiful rhythmic stagger for pie segment expansion
      .attrTween('d', function (d) {
        const interpolate = d3.interpolate({ startAngle: d.startAngle, endAngle: d.startAngle }, d);
        return function (t) {
          return arc(interpolate(t)) || '';
        };
      });

    // Add text descriptors inside center hole
    svg.append('text')
      .attr('class', 'center-label fill-slate-400 dark:fill-slate-500 font-semibold text-[10px]')
      .attr('text-anchor', 'middle')
      .attr('dy', '-5px')
      .text('Source representation');

    svg.append('text')
      .attr('class', 'center-val fill-slate-800 dark:fill-slate-100 font-bold text-sm')
      .attr('text-anchor', 'middle')
      .attr('dy', '15px')
      .text(`${totalTranslations} logs`);

  }, [history, dimensions, totalTranslations]);

  return (
    <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-150 dark:border-slate-700 shadow-xl overflow-hidden mt-8">
      
      {/* Dashboard Top Info panel */}
      <div className="p-6 border-b border-slate-100 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-500" />
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Translation Metrics Board</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Real-time usage analysis of current session cache</p>
        </div>

        <div className="flex items-center gap-1.5 self-start md:self-center">
          <Calendar className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            Session updated: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="p-12 text-center text-slate-400 dark:text-slate-500">
          <BarChart2 className="w-12 h-12 mx-auto stroke-1 text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-sm font-bold">Metrics Dashboard is Empty</p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Translate phrases in the main window to build a dynamic analytical chart overlay.</p>
        </div>
      ) : (
        <div className="p-6 sm:p-8 space-y-8">
          
          {/* Grid Cards of summary numbers */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            
            {/* CARD 1: Total Queries */}
            <div className="p-5 bg-gradient-to-tr from-blue-50/50 to-indigo-50/20 dark:from-blue-950/20 dark:to-transparent border border-blue-100/40 dark:border-slate-700 rounded-2xl">
              <div className="flex items-center gap-2 mb-2">
                <Hash className="w-4 h-4 text-blue-500" />
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">TranslationsDone</span>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-slate-100"><AnimatedCounter value={totalTranslations} /></p>
              <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 mt-1">Total api queries processed</p>
            </div>

            {/* CARD 2: Characters through */}
            <div className="p-5 bg-gradient-to-tr from-indigo-50/50 to-violet-50/20 dark:from-indigo-950/20 dark:to-transparent border border-indigo-100/40 dark:border-slate-700 rounded-2xl">
              <div className="flex items-center gap-2 mb-2">
                <Bookmark className="w-4 h-4 text-indigo-500" />
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Characters</span>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-slate-100">
                <AnimatedCounter value={totalCharacters} />
              </p>
              <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 mt-1">Sum of characters translated</p>
            </div>

            {/* CARD 3: Avg phrase size */}
            <div className="p-5 bg-gradient-to-tr from-emerald-50/50 to-teal-50/20 dark:from-emerald-950/20 dark:to-transparent border border-emerald-100/40 dark:border-slate-700 rounded-2xl">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Avg Phrase length</span>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-slate-100">
                <AnimatedCounter value={avgCharacters} /> <span className="text-xs font-normal">chars</span>
              </p>
              <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 mt-1">Average input character payload</p>
            </div>

            {/* CARD 4: Top Target Dialect */}
            <div className="p-5 bg-gradient-to-tr from-amber-50/50 to-orange-50/20 dark:from-amber-950/20 dark:to-transparent border border-amber-100/40 dark:border-slate-700 rounded-2xl">
              <div className="flex items-center gap-2 mb-2">
                <Languages className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Top Target Dial</span>
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100 truncate" title={topTargetLanguage}>
                {topTargetLanguage}
              </p>
              <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 mt-1">Most frequent translation output</p>
            </div>

          </div>

          {/* Graphical Layout Row (using D3) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4">
            
            {/* Target Language Distributions */}
            <div className="bg-slate-50/50 dark:bg-slate-900/45 border border-slate-100 dark:border-slate-700/60 rounded-2xl p-5 flex flex-col items-center">
              <div className="flex items-center gap-2 self-start mb-4">
                <BarChart2 className="w-4.5 h-4.5 text-blue-500" />
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">Top 5 Target Languages</h3>
              </div>
              <div className="relative w-full flex justify-center items-center">
                <svg ref={barChartRef} className="max-w-full overflow-visible"></svg>
              </div>
              <p className="text-[10px] text-slate-400 mt-2">D3 Bar representation indicating count of items translated to each destination language.</p>
            </div>

            {/* Source Dialect Distributions */}
            <div className="bg-slate-50/50 dark:bg-slate-900/45 border border-slate-100 dark:border-slate-700/60 rounded-2xl p-5 flex flex-col items-center">
              <div className="flex items-center gap-2 self-start mb-4">
                <PieIcon className="w-4.5 h-4.5 text-indigo-500" />
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">Source Dialect Composition</h3>
              </div>
              <div className="relative w-full flex justify-center items-center">
                <svg ref={donutChartRef} className="max-w-full overflow-visible"></svg>
              </div>
              <p className="text-[10px] text-slate-400 mt-2">Hover arcs to discover source languages identified manually or through Automatic Detection.</p>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
