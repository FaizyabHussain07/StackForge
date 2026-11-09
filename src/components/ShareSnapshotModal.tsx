import React, { useRef, useEffect, useState } from 'react';
import { PlayerProfile, RunRecord } from '../types/game';
import { sound } from '../services/audio';
import {
  X,
  Share2,
  Download,
  Copy,
  Check,
  Flame,
  Trophy,
  ExternalLink,
  MessageCircle,
  Send,
  Zap,
} from 'lucide-react';

interface ShareSnapshotModalProps {
  isOpen: boolean;
  onClose: () => void;
  run: RunRecord;
  profile: PlayerProfile;
}

export const ShareSnapshotModal: React.FC<ShareSnapshotModalProps> = ({
  isOpen,
  onClose,
  run,
  profile,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPost, setCopiedPost] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState<string>('');

  if (!isOpen) return null;

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : 'https://stackforge.app';
  const shareUrl = `${currentUrl}/?ref=${encodeURIComponent(profile.id)}&replay=${encodeURIComponent(run.id)}&score=${run.score}&floor=${run.height}`;

  const prewrittenPost = `🔥 I just forged a tower of ${run.height} FLOORS with a score of ${run.score} PTS in Stackforge! 
Accuracy: ${run.accuracy}% | Max Combo: x${run.maxCombo}
Can you beat my architect record? Play now and challenge me:
${shareUrl}`;

  // Render high-res snapshot card on HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#090d16');
    bgGrad.addColorStop(0.4, '#13111c');
    bgGrad.addColorStop(1, '#1c0c09');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Decorative cyber grid
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.08)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Outer notched border
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 6;
    ctx.strokeRect(40, 40, W - 80, H - 80);

    // Inner gold frame
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2;
    ctx.strokeRect(52, 52, W - 104, H - 104);

    // Header Badge: STACKFORGE 3D
    ctx.fillStyle = '#f97316';
    ctx.fillRect(70, 70, 240, 48);
    ctx.fillStyle = '#090d16';
    ctx.font = 'bold 24px "Chakra Petch", sans-serif';
    ctx.fillText('⚡ STACKFORGE 3D', 88, 102);

    // Verified Fair-Play Seal
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('VERIFIED FAIR-PLAY SCORE', W - 360, 102);

    // Player Info Box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(70, 150, W - 140, 130);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(70, 150, W - 140, 130);

    // Avatar
    ctx.font = '64px sans-serif';
    ctx.fillText(profile.avatar || '🔥', 100, 238);

    // Display Name
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px "Chakra Petch", sans-serif';
    ctx.fillText(profile.displayName, 190, 215);

    // Architect Tier
    const tier = run.height >= 50 ? 'CELESTIAL TITAN' : run.height >= 30 ? 'FORGE MASTER' : run.height >= 15 ? 'FLAME MASON' : 'SPARK NOVICE';
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(`RANK: ${tier} • ${run.isGuest ? 'GUEST ARCHITECT' : 'GOOGLE VERIFIED'}`, 190, 252);

    // Hero Stats Showcase
    // 1. Tower Height
    ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
    ctx.fillRect(70, 310, 450, 260);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 4;
    ctx.strokeRect(70, 310, 450, 260);

    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.fillText('TOWER ALTITUDE REACHED', 100, 355);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 110px "Chakra Petch", sans-serif';
    ctx.fillText(`${run.height}`, 100, 480);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 28px "Chakra Petch", sans-serif';
    ctx.fillText('FLOORS STACKED', 100, 530);

    // 2. Score
    ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
    ctx.fillRect(560, 310, 450, 260);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 4;
    ctx.strokeRect(560, 310, 450, 260);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.fillText('FINAL SCORE POINTS', 590, 355);

    ctx.fillStyle = '#facc15';
    ctx.font = '900 110px "Chakra Petch", sans-serif';
    ctx.fillText(`${run.score}`, 590, 480);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 28px "Chakra Petch", sans-serif';
    ctx.fillText('POINTS RECORD', 590, 530);

    // Secondary Stats Row
    const statsY = 600;
    const statsBoxW = 290;
    const statsGap = 35;

    // Perfect Drops
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(70, statsY, statsBoxW, 160);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(70, statsY, statsBoxW, 160);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText('PERFECT DROPS', 90, statsY + 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 52px "Chakra Petch", sans-serif';
    ctx.fillText(`${run.perfectDrops}`, 90, statsY + 110);

    // Accuracy
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(70 + statsBoxW + statsGap, statsY, statsBoxW, 160);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;
    ctx.strokeRect(70 + statsBoxW + statsGap, statsY, statsBoxW, 160);

    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText('DROP ACCURACY', 90 + statsBoxW + statsGap, statsY + 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 52px "Chakra Petch", sans-serif';
    ctx.fillText(`${run.accuracy}%`, 90 + statsBoxW + statsGap, statsY + 110);

    // Max Combo
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(70 + (statsBoxW + statsGap) * 2, statsY, statsBoxW, 160);
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.strokeRect(70 + (statsBoxW + statsGap) * 2, statsY, statsBoxW, 160);

    ctx.fillStyle = '#f43f5e';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText('MAX COMBO', 90 + (statsBoxW + statsGap) * 2, statsY + 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 52px "Chakra Petch", sans-serif';
    ctx.fillText(`x${run.maxCombo}`, 90 + (statsBoxW + statsGap) * 2, statsY + 110);

    // Footer Challenge Banner
    ctx.fillStyle = '#f97316';
    ctx.fillRect(70, 790, W - 140, 130);

    ctx.fillStyle = '#090d16';
    ctx.font = '900 36px "Chakra Petch", sans-serif';
    ctx.fillText('CAN YOU BEAT THIS TOWER?', 100, 845);

    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.fillText('PLAY NOW & WATCH REPLAY AT STACKFORGE.APP', 100, 885);

    // Date & timestamp
    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px "JetBrains Mono", monospace';
    ctx.fillText(`RECORDED ON: ${new Date(run.timestamp).toUTCString()}`, 70, 960);
    ctx.fillText(`CHALLENGE ID: SF-${run.id.slice(-8).toUpperCase()}`, W - 380, 960);

    setSnapshotUrl(canvas.toDataURL('image/png'));
  }, [run, profile]);

  const handleDownloadImage = () => {
    sound.playClick();
    if (!snapshotUrl) return;
    const link = document.createElement('a');
    link.download = `Stackforge_${profile.displayName}_Floor${run.height}.png`;
    link.href = snapshotUrl;
    link.click();
  };

  const handleCopyPost = () => {
    sound.playClick();
    navigator.clipboard.writeText(prewrittenPost);
    setCopiedPost(true);
    setTimeout(() => setCopiedPost(false), 2000);
  };

  const handleCopyLink = () => {
    sound.playClick();
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Direct Social Share Links
  const shareTwitter = () => {
    const text = encodeURIComponent(`🔥 I just forged a tower of ${run.height} FLOORS (${run.score} PTS) in Stackforge! Can you beat my record? Watch replay & play:`);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(shareUrl)}`, '_blank');
  };

  const shareWhatsApp = () => {
    const text = encodeURIComponent(prewrittenPost);
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const shareTelegram = () => {
    const text = encodeURIComponent(`🔥 I forged ${run.height} FLOORS (${run.score} PTS) in Stackforge! Can you beat my tower?`);
    window.open(`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${text}`, '_blank');
  };

  const shareReddit = () => {
    const title = encodeURIComponent(`I stacked ${run.height} floors (${run.score} pts) in Stackforge 3D! Can you beat it?`);
    window.open(`https://reddit.com/submit?url=${encodeURIComponent(shareUrl)}&title=${title}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200">
      <div className="panel-notched-lg relative max-w-2xl w-full border-2 border-orange-500 bg-slate-900 p-5 sm:p-7 shadow-hard-amber max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          data-nav="btn-close-share-modal"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center border border-slate-700 bg-slate-800 text-slate-400 hover:border-orange-500 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center border-2 border-orange-500 bg-orange-600/20 text-orange-400 shadow-hard-amber">
            <Share2 className="h-6 w-6 text-orange-400" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-black text-white text-outline-sm">
              VICTORY CARD & SOCIAL SHARE
            </h2>
            <p className="font-mono text-xs text-orange-400 uppercase">
              Instant Snapshot, Replay Link & Ready-Made Post
            </p>
          </div>
        </div>

        {/* Generated Snapshot Preview Canvas */}
        <div className="mt-5 border-2 border-orange-950 bg-slate-950 p-2 shadow-hard">
          <canvas
            ref={canvasRef}
            className="w-full max-h-[280px] object-contain mx-auto block rounded shadow-lg"
          />
        </div>

        {/* Snapshot Image Download & Copy Actions */}
        <div className="mt-3 flex gap-2">
          <button
            data-nav="btn-download-snapshot"
            onClick={handleDownloadImage}
            className="btn-skew flex-1 border-2 border-amber-400 bg-amber-400 py-2.5 font-display text-xs font-black tracking-wider text-slate-950 shadow-hard-amber hover:bg-amber-300 uppercase flex items-center justify-center gap-2"
          >
            <Download className="h-4 w-4" />
            <span>Download Victory Snapshot Card</span>
          </button>
        </div>

        {/* Ready-Made Viral Post Box */}
        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between">
            <label className="font-mono text-xs font-bold text-orange-300 uppercase flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-orange-400" />
              <span>Pre-Written Social Post (Ready to Paste)</span>
            </label>
            <button
              data-nav="btn-copy-post-text"
              onClick={handleCopyPost}
              className="font-mono text-[11px] text-amber-400 hover:text-amber-200 flex items-center gap-1"
            >
              {copiedPost ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedPost ? 'Copied Post!' : 'Copy Text'}</span>
            </button>
          </div>

          <textarea
            data-nav="textarea-prewritten-post"
            readOnly
            rows={4}
            value={prewrittenPost}
            className="w-full border-2 border-orange-950 bg-slate-950 p-3 font-mono text-xs text-orange-200 focus:outline-none focus:border-orange-500 rounded resize-none"
          />
        </div>

        {/* One-Click Direct Social Buttons */}
        <div className="mt-4">
          <span className="block font-mono text-[11px] font-bold text-slate-400 uppercase mb-2">
            One-Click Public Share:
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              data-nav="btn-share-twitter"
              onClick={shareTwitter}
              className="border border-slate-700 bg-slate-800 hover:border-cyan-400 hover:text-cyan-300 px-3 py-2 font-display text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Twitter / X</span>
            </button>

            <button
              data-nav="btn-share-whatsapp"
              onClick={shareWhatsApp}
              className="border border-slate-700 bg-slate-800 hover:border-emerald-400 hover:text-emerald-300 px-3 py-2 font-display text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
              <span>WhatsApp</span>
            </button>

            <button
              data-nav="btn-share-telegram"
              onClick={shareTelegram}
              className="border border-slate-700 bg-slate-800 hover:border-sky-400 hover:text-sky-300 px-3 py-2 font-display text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
            >
              <Send className="h-3.5 w-3.5 text-sky-400" />
              <span>Telegram</span>
            </button>

            <button
              data-nav="btn-share-reddit"
              onClick={shareReddit}
              className="border border-slate-700 bg-slate-800 hover:border-orange-400 hover:text-orange-300 px-3 py-2 font-display text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Reddit</span>
            </button>
          </div>
        </div>

        {/* Direct Challenge Link */}
        <div className="mt-4 flex items-center gap-2 border border-orange-950 bg-slate-950 p-2.5">
          <input
            data-nav="input-share-link"
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 bg-transparent font-mono text-xs text-orange-300 truncate focus:outline-none"
          />
          <button
            data-nav="btn-copy-direct-link"
            onClick={handleCopyLink}
            className="btn-skew border border-orange-500 bg-orange-600/30 px-3 py-1 font-mono text-xs font-bold text-orange-200 hover:bg-orange-600/50 uppercase flex items-center gap-1 shrink-0"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
