"use client";

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { Scissors, Music, Type, Download, Loader2, CheckCircle2, RotateCcw } from 'lucide-react';
import { useSearchParams } from 'next/navigation';

function EditorContent() {
  const [loaded, setLoaded] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [finished, setFinished] = useState(false);
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const searchParams = useSearchParams();
  const ytUrl = searchParams.get('url');

  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(10);
  const [text, setText] = useState('');

  useEffect(() => {
    load();
    if (ytUrl) fetchMetadata(ytUrl);
  }, [ytUrl]);

  const fetchMetadata = async (url: string) => {
    try {
      const res = await fetch(`/api/video?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      if (data.streamUrl) {
        setVideoUrl(data.streamUrl);
        setEndTime(data.duration || 10);
      }
    } catch (err) { console.error(err); }
  };

  const load = async () => {
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
    if (!ffmpegRef.current) {
      ffmpegRef.current = new FFmpeg();
    }
    const ffmpeg = ffmpegRef.current;
    ffmpeg.on('progress', ({ progress }) => setProgress(Math.round(progress * 100)));
    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
    setLoaded(true);
  };

  const handleProcess = async () => {
    setProcessing(true);
    const ffmpeg = ffmpegRef.current;
    if (!ffmpeg) return;
    await ffmpeg.writeFile('input.mp4', await fetchFile(videoUrl!));
    await ffmpeg.exec(['-i', 'input.mp4', '-ss', startTime.toString(), '-to', endTime.toString(), 'output.mp4']);
    const data = await ffmpeg.readFile('output.mp4');
    const url = URL.createObjectURL(new Blob([(data as any).buffer], { type: 'video/mp4' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'edited_video.mp4'; a.click();
    setProcessing(false); setFinished(true);
  };

  return (
    <div className="animate-fade-in" style={{ height: 'calc(100vh - 4rem)', display: 'flex', gap: '2rem' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="card glass-effect" style={{ flex: 1, display: 'flex', alignItems: 'center', justifySelf: 'center', background: '#000', borderRadius: '16px', overflow: 'hidden', position: 'relative' }}>
          {videoUrl ? (
            <video src={videoUrl} controls style={{ maxWidth: '100%', maxHeight: '100%' }} />
          ) : (
            <p style={{ color: 'white' }}>Select a video to start editing</p>
          )}
          {!loaded && (
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
              <Loader2 className="animate-spin" color="var(--primary)" size={40} />
              <p style={{ marginTop: '1rem', color: 'white' }}>Initializing Engine...</p>
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ width: '350px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <h4 style={{ fontWeight: 800 }}>Editor Tools</h4>
        <div>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>TRIM RANGE (SECONDS)</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
            <input type="number" value={startTime} onChange={(e) => setStartTime(Number(e.target.value))} className="input-main" placeholder="Start" />
            <input type="number" value={endTime} onChange={(e) => setEndTime(Number(e.target.value))} className="input-main" placeholder="End" />
          </div>
        </div>
        
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <button 
            className="btn btn-primary" 
            onClick={handleProcess} 
            disabled={!videoUrl || processing || !loaded}
            style={{ width: '100%', padding: '1rem' }}
          >
            {processing ? `Processing ${progress}%` : <><Download size={20} /> Export Video</>}
          </button>
          {finished && (
            <div style={{ padding: '0.75rem', background: '#dcfce7', color: '#166534', borderRadius: '8px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={16} /> Export Successful!
            </div>
          )}
          <button className="btn" style={{ background: 'transparent', color: 'var(--text-muted)' }} onClick={() => window.location.reload()}>
            <RotateCcw size={18} /> Reset
          </button>
        </div>
      </div>
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <Loader2 className="animate-spin" size={32} color="var(--primary)" />
      </div>
    }>
      <EditorContent />
    </Suspense>
  );
}
