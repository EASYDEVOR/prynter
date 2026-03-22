'use client';

import { useState, useEffect, useCallback } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount, usePublicClient, useWalletClient } from 'wagmi';
import { parseUnits, formatUnits, getContract } from 'viem';
import { ERC20_FACTORY_ABI, ERC20_TOKEN_ABI, ERC721_FACTORY_ABI, ERC721_TOKEN_ABI } from '../abis';
import contractAddresses from '../utils/contractAddresses.json';

// ─── Types ────────────────────────────────────────────────────────────────────
interface TokenInfo {
  tokenAddress: string;
  name: string;
  symbol: string;
  creator: string;
  createdAt: bigint;
  tokenType: string;
}

interface Toast {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

// ─── Toast Component ──────────────────────────────────────────────────────────
function ToastContainer({ toasts, onRemove }: { toasts: Toast[]; onRemove: (id: number) => void }) {
  return (
    <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {toasts.map(t => (
        <div key={t.id} className={`toast toast-${t.type}`} onClick={() => onRemove(t.id)} style={{ cursor: 'pointer' }}>
          <span>{t.type === 'success' ? '✓' : t.type === 'error' ? '✗' : 'ℹ'}</span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <div className="label">{label}</div>
      <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--green)', fontFamily: 'Space Mono, monospace' }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, fontFamily: 'Space Mono, monospace' }}>{sub}</div>}
    </div>
  );
}

// ─── Token Row ────────────────────────────────────────────────────────────────
function TokenRow({ token, onMint, onBurn, isOwner }: {
  token: TokenInfo;
  onMint: (token: TokenInfo) => void;
  onBurn: (token: TokenInfo) => void;
  isOwner: boolean;
}) {
  const short = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  const date = new Date(Number(token.createdAt) * 1000).toLocaleDateString();

  return (
    <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 8,
          background: token.tokenType === 'ERC20' ? 'var(--green-glow)' : 'rgba(88,101,242,0.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 20, border: `1px solid ${token.tokenType === 'ERC20' ? 'rgba(0,200,5,0.2)' : 'rgba(88,101,242,0.2)'}`
        }}>
          {token.tokenType === 'ERC20' ? '🪙' : '🖼️'}
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{token.name} <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>({token.symbol})</span></div>
          <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
            {short(token.tokenAddress)} · {date}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className={`badge ${token.tokenType === 'ERC20' ? 'badge-green' : 'badge-blue'}`}>
          {token.tokenType}
        </span>
        <a
          href={`https://explorer.testnet.chain.robinhood.com/address/${token.tokenAddress}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary"
          style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
        >
          ↗ Explorer
        </a>
        {isOwner && (
          <>
            <button className="btn-secondary" onClick={() => onMint(token)}>Mint</button>
            <button className="btn-danger" onClick={() => onBurn(token)}>Burn</button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function PrynterApp() {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();

  const [tab, setTab] = useState<'erc20' | 'nft' | 'mytokens'>('erc20');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [loading, setLoading] = useState(false);
  const [myTokens, setMyTokens] = useState<TokenInfo[]>([]);
  const [loadingTokens, setLoadingTokens] = useState(false);

  // Modal state
  const [mintModal, setMintModal] = useState<TokenInfo | null>(null);
  const [burnModal, setBurnModal] = useState<TokenInfo | null>(null);
  const [mintAmount, setMintAmount] = useState('');
  const [mintTo, setMintTo] = useState('');
  const [burnAmount, setBurnAmount] = useState('');
  const [burnTokenId, setBurnTokenId] = useState('');

  // ERC-20 form
  const [e20Name, setE20Name] = useState('');
  const [e20Symbol, setE20Symbol] = useState('');
  const [e20Decimals, setE20Decimals] = useState('18');
  const [e20Supply, setE20Supply] = useState('');

  // ERC-721 form
  const [e721Name, setE721Name] = useState('');
  const [e721Symbol, setE721Symbol] = useState('');
  const [e721BaseURI, setE721BaseURI] = useState('');
  const [e721MaxSupply, setE721MaxSupply] = useState('0');

  const addToast = useCallback((type: Toast['type'], message: string) => {
    const id = Date.now();
    setToasts(p => [...p, { id, type, message }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 5000);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts(p => p.filter(t => t.id !== id));
  }, []);

  // Load user tokens
  const loadMyTokens = useCallback(async () => {
    if (!address || !publicClient) return;
    setLoadingTokens(true);
    try {
      const erc20 = await publicClient.readContract({
        address: contractAddresses.erc20Factory as `0x${string}`,
        abi: ERC20_FACTORY_ABI,
        functionName: 'getTokensByCreator',
        args: [address],
      }) as TokenInfo[];

      const erc721 = await publicClient.readContract({
        address: contractAddresses.erc721Factory as `0x${string}`,
        abi: ERC721_FACTORY_ABI,
        functionName: 'getNFTsByCreator',
        args: [address],
      }) as TokenInfo[];

      setMyTokens([...erc20, ...erc721].sort((a, b) => Number(b.createdAt) - Number(a.createdAt)));
    } catch (e) {
      console.error(e);
    }
    setLoadingTokens(false);
  }, [address, publicClient]);

  useEffect(() => {
    if (isConnected && address) {
      loadMyTokens();
      setMintTo(address);
    }
  }, [isConnected, address, loadMyTokens]);

  // Deploy ERC-20
  const deployERC20 = async () => {
    if (!walletClient || !publicClient) return;
    if (!e20Name || !e20Symbol || !e20Supply) {
      addToast('error', 'Please fill all required fields');
      return;
    }
    setLoading(true);
    try {
      addToast('info', 'Deploying ERC-20 token...');
      const hash = await walletClient.writeContract({
        address: contractAddresses.erc20Factory as `0x${string}`,
        abi: ERC20_FACTORY_ABI,
        functionName: 'createERC20Token',
        args: [e20Name, e20Symbol, parseInt(e20Decimals), BigInt(e20Supply)],
      });
      addToast('info', 'Transaction submitted, waiting...');
      await publicClient.waitForTransactionReceipt({ hash });
      addToast('success', `${e20Symbol} token deployed successfully!`);
      setE20Name(''); setE20Symbol(''); setE20Supply('');
      loadMyTokens();
      setTab('mytokens');
    } catch (e: any) {
      addToast('error', e?.shortMessage || e?.message || 'Deployment failed');
    }
    setLoading(false);
  };

  // Deploy ERC-721
  const deployERC721 = async () => {
    if (!walletClient || !publicClient) return;
    if (!e721Name || !e721Symbol) {
      addToast('error', 'Please fill all required fields');
      return;
    }
    setLoading(true);
    try {
      addToast('info', 'Deploying NFT collection...');
      const hash = await walletClient.writeContract({
        address: contractAddresses.erc721Factory as `0x${string}`,
        abi: ERC721_FACTORY_ABI,
        functionName: 'createERC721Token',
        args: [e721Name, e721Symbol, e721BaseURI, BigInt(e721MaxSupply)],
      });
      addToast('info', 'Transaction submitted, waiting...');
      await publicClient.waitForTransactionReceipt({ hash });
      addToast('success', `${e721Symbol} NFT collection deployed!`);
      setE721Name(''); setE721Symbol(''); setE721BaseURI(''); setE721MaxSupply('0');
      loadMyTokens();
      setTab('mytokens');
    } catch (e: any) {
      addToast('error', e?.shortMessage || e?.message || 'Deployment failed');
    }
    setLoading(false);
  };

  // Mint tokens
  const handleMint = async () => {
    if (!mintModal || !walletClient || !publicClient || !mintTo) return;
    setLoading(true);
    try {
      addToast('info', 'Minting tokens...');
      let hash;
      if (mintModal.tokenType === 'ERC20') {
        const decimals = await publicClient.readContract({
          address: mintModal.tokenAddress as `0x${string}`,
          abi: ERC20_TOKEN_ABI,
          functionName: 'decimals',
        }) as number;
        hash = await walletClient.writeContract({
          address: mintModal.tokenAddress as `0x${string}`,
          abi: ERC20_TOKEN_ABI,
          functionName: 'mint',
          args: [mintTo as `0x${string}`, parseUnits(mintAmount, decimals)],
        });
      } else {
        hash = await walletClient.writeContract({
          address: mintModal.tokenAddress as `0x${string}`,
          abi: ERC721_TOKEN_ABI,
          functionName: 'mint',
          args: [mintTo as `0x${string}`],
        });
      }
      await publicClient.waitForTransactionReceipt({ hash });
      addToast('success', `Successfully minted ${mintModal.tokenType === 'ERC20' ? mintAmount + ' ' + mintModal.symbol : 'NFT'}!`);
      setMintModal(null);
      setMintAmount('');
    } catch (e: any) {
      addToast('error', e?.shortMessage || 'Mint failed');
    }
    setLoading(false);
  };

  // Burn tokens
  const handleBurn = async () => {
    if (!burnModal || !walletClient || !publicClient) return;
    setLoading(true);
    try {
      addToast('info', 'Burning tokens...');
      let hash;
      if (burnModal.tokenType === 'ERC20') {
        const decimals = await publicClient.readContract({
          address: burnModal.tokenAddress as `0x${string}`,
          abi: ERC20_TOKEN_ABI,
          functionName: 'decimals',
        }) as number;
        hash = await walletClient.writeContract({
          address: burnModal.tokenAddress as `0x${string}`,
          abi: ERC20_TOKEN_ABI,
          functionName: 'burn',
          args: [parseUnits(burnAmount, decimals)],
        });
      } else {
        hash = await walletClient.writeContract({
          address: burnModal.tokenAddress as `0x${string}`,
          abi: ERC721_TOKEN_ABI,
          functionName: 'burn',
          args: [BigInt(burnTokenId)],
        });
      }
      await publicClient.waitForTransactionReceipt({ hash });
      addToast('success', 'Tokens burned successfully!');
      setBurnModal(null);
      setBurnAmount('');
      setBurnTokenId('');
    } catch (e: any) {
      addToast('error', e?.shortMessage || 'Burn failed');
    }
    setLoading(false);
  };

  const short = (addr: string) => `${addr?.slice(0, 6)}...${addr?.slice(-4)}`;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)' }}>

      {/* ── Ticker Tape ── */}
      <div className="ticker-wrap" style={{ padding: '6px 0' }}>
        <div className="ticker-content">
          {Array(4).fill(null).map((_, i) => (
            <span key={i} style={{ fontFamily: 'Space Mono, monospace', fontSize: 11, color: 'var(--text-secondary)', padding: '0 32px' }}>
              🟢 PRYNTER · ROBINHOOD CHAIN TESTNET · CHAIN ID 46630 · ERC-20 · ERC-721 · MINT · BURN · DEPLOY &nbsp;&nbsp;&nbsp;
            </span>
          ))}
        </div>
      </div>

      {/* ── Header ── */}
      <header style={{
        borderBottom: '1px solid var(--border)',
        padding: '0 32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 64,
        position: 'sticky',
        top: 0,
        background: 'rgba(0,0,0,0.95)',
        backdropFilter: 'blur(12px)',
        zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, background: 'var(--green)',
            borderRadius: 6, display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 18,
          }}>🖨️</div>
          <span style={{ fontWeight: 800, fontSize: 20, letterSpacing: '-0.02em' }}>PRYNTER</span>
          <span className="badge badge-green" style={{ marginLeft: 4 }}>
            <span className="live-dot" style={{ width: 5, height: 5 }}></span>
            TESTNET
          </span>
        </div>
        <ConnectButton />
      </header>

      {/* ── Hero ── */}
      {!isConnected && (
        <div style={{ padding: '80px 32px', textAlign: 'center', maxWidth: 640, margin: '0 auto' }} className="animate-fade-up">
          <div style={{ fontSize: 72, marginBottom: 16 }}>🖨️</div>
          <h1 style={{ fontSize: 52, fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: 16 }}>
            Deploy tokens.<br />
            <span style={{ color: 'var(--green)' }}>On Robinhood Chain.</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 18, marginBottom: 36, lineHeight: 1.6 }}>
            Create ERC-20 tokens and ERC-721 NFTs on Robinhood Chain Testnet.
            Mint to any address. Burn what you don't need.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <ConnectButton label="Connect Wallet to Start" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginTop: 64 }}>
            {[
              { icon: '🪙', title: 'ERC-20 Tokens', desc: 'Deploy fungible tokens with custom supply, decimals, and symbol' },
              { icon: '🖼️', title: 'ERC-721 NFTs', desc: 'Launch NFT collections with max supply and base URI' },
              { icon: '🔥', title: 'Mint & Burn', desc: 'Mint to any address or burn tokens from your wallet' },
            ].map(f => (
              <div key={f.title} className="card" style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 28, marginBottom: 8 }}>{f.icon}</div>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>{f.title}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.5 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── App (connected) ── */}
      {isConnected && (
        <main style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px' }}>

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }} className="animate-fade-up">
            <StatCard label="Your Tokens" value={myTokens.filter(t => t.tokenType === 'ERC20').length.toString()} sub="ERC-20 deployed" />
            <StatCard label="Your NFTs" value={myTokens.filter(t => t.tokenType === 'ERC721').length.toString()} sub="ERC-721 deployed" />
            <StatCard label="Chain" value="46630" sub="Robinhood Testnet" />
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--border)', marginBottom: 32 }} className="animate-fade-up-1">
            {[
              { id: 'erc20', label: '🪙 Deploy ERC-20' },
              { id: 'nft', label: '🖼️ Deploy NFT' },
              { id: 'mytokens', label: `📋 My Tokens (${myTokens.length})` },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={tab === t.id ? 'tab-active' : ''}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  padding: '12px 20px', fontFamily: 'Syne, sans-serif',
                  fontWeight: 600, fontSize: 14, color: tab === t.id ? 'var(--green)' : 'var(--text-secondary)',
                  borderBottom: tab === t.id ? '2px solid var(--green)' : '2px solid transparent',
                  transition: 'color 0.2s', whiteSpace: 'nowrap',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* ── ERC-20 Form ── */}
          {tab === 'erc20' && (
            <div className="card animate-fade-up-2" style={{ maxWidth: 560 }}>
              <h2 style={{ fontWeight: 800, fontSize: 22, marginBottom: 4 }}>Deploy ERC-20 Token</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 24 }}>
                Launch a fungible token on Robinhood Chain Testnet
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label className="label">Token Name *</label>
                  <input className="prynter-input" placeholder="e.g. My Awesome Token" value={e20Name} onChange={e => setE20Name(e.target.value)} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="label">Symbol *</label>
                    <input className="prynter-input" placeholder="e.g. MAT" value={e20Symbol} onChange={e => setE20Symbol(e.target.value.toUpperCase())} maxLength={10} />
                  </div>
                  <div>
                    <label className="label">Decimals</label>
                    <input className="prynter-input" type="number" placeholder="18" value={e20Decimals} onChange={e => setE20Decimals(e.target.value)} min="0" max="18" />
                  </div>
                </div>
                <div>
                  <label className="label">Initial Supply *</label>
                  <input className="prynter-input" type="number" placeholder="e.g. 1000000" value={e20Supply} onChange={e => setE20Supply(e.target.value)} min="0" />
                </div>

                <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, padding: 16, marginTop: 4 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Preview</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Space Mono, monospace', fontSize: 13 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Token</span>
                    <span>{e20Name || '—'} ({e20Symbol || '—'})</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Space Mono, monospace', fontSize: 13, marginTop: 6 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Supply</span>
                    <span style={{ color: 'var(--green)' }}>{e20Supply ? Number(e20Supply).toLocaleString() : '—'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Space Mono, monospace', fontSize: 13, marginTop: 6 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Owner</span>
                    <span>{address ? short(address) : '—'}</span>
                  </div>
                </div>

                <button className="btn-primary" onClick={deployERC20} disabled={loading || !e20Name || !e20Symbol || !e20Supply}>
                  {loading ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><span className="spinner"></span> Deploying...</span> : '🚀 Deploy Token'}
                </button>
              </div>
            </div>
          )}

          {/* ── ERC-721 Form ── */}
          {tab === 'nft' && (
            <div className="card animate-fade-up-2" style={{ maxWidth: 560 }}>
              <h2 style={{ fontWeight: 800, fontSize: 22, marginBottom: 4 }}>Deploy NFT Collection</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 24 }}>
                Launch an ERC-721 NFT collection on Robinhood Chain Testnet
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label className="label">Collection Name *</label>
                  <input className="prynter-input" placeholder="e.g. Prynter Passes" value={e721Name} onChange={e => setE721Name(e.target.value)} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="label">Symbol *</label>
                    <input className="prynter-input" placeholder="e.g. PRNT" value={e721Symbol} onChange={e => setE721Symbol(e.target.value.toUpperCase())} maxLength={10} />
                  </div>
                  <div>
                    <label className="label">Max Supply (0 = unlimited)</label>
                    <input className="prynter-input" type="number" placeholder="0" value={e721MaxSupply} onChange={e => setE721MaxSupply(e.target.value)} min="0" />
                  </div>
                </div>
                <div>
                  <label className="label">Base URI (optional)</label>
                  <input className="prynter-input" placeholder="ipfs://..." value={e721BaseURI} onChange={e => setE721BaseURI(e.target.value)} />
                </div>

                <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, padding: 16, marginTop: 4 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Preview</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Space Mono, monospace', fontSize: 13 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Collection</span>
                    <span>{e721Name || '—'} ({e721Symbol || '—'})</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Space Mono, monospace', fontSize: 13, marginTop: 6 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Max Supply</span>
                    <span style={{ color: 'var(--green)' }}>{e721MaxSupply === '0' ? 'Unlimited' : Number(e721MaxSupply).toLocaleString()}</span>
                  </div>
                </div>

                <button className="btn-primary" onClick={deployERC721} disabled={loading || !e721Name || !e721Symbol}>
                  {loading ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><span className="spinner"></span> Deploying...</span> : '🚀 Deploy NFT Collection'}
                </button>
              </div>
            </div>
          )}

          {/* ── My Tokens ── */}
          {tab === 'mytokens' && (
            <div className="animate-fade-up-2">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <div>
                  <h2 style={{ fontWeight: 800, fontSize: 22 }}>My Tokens</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 2 }}>All tokens deployed from {address ? short(address) : ''}</p>
                </div>
                <button className="btn-secondary" onClick={loadMyTokens} disabled={loadingTokens}>
                  {loadingTokens ? '⟳ Loading...' : '↺ Refresh'}
                </button>
              </div>

              {loadingTokens ? (
                <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-secondary)' }}>
                  <div className="spinner" style={{ width: 28, height: 28, borderWidth: 3, borderTopColor: 'var(--green)', margin: '0 auto 12px' }}></div>
                  <div>Loading your tokens...</div>
                </div>
              ) : myTokens.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: 60 }}>
                  <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
                  <div style={{ fontWeight: 700, marginBottom: 8 }}>No tokens yet</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Deploy your first token using the tabs above</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {myTokens.map(t => (
                    <TokenRow
                      key={t.tokenAddress}
                      token={t}
                      isOwner={true}
                      onMint={token => { setMintModal(token); setMintTo(address || ''); }}
                      onBurn={token => setBurnModal(token)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      )}

      {/* ── Mint Modal ── */}
      {mintModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="card" style={{ width: '100%', maxWidth: 460 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontWeight: 800, fontSize: 20 }}>Mint {mintModal.symbol}</h3>
              <button onClick={() => setMintModal(null)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 20 }}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="label">Recipient Address</label>
                <input className="prynter-input" placeholder="0x..." value={mintTo} onChange={e => setMintTo(e.target.value)} />
              </div>
              {mintModal.tokenType === 'ERC20' && (
                <div>
                  <label className="label">Amount</label>
                  <input className="prynter-input" type="number" placeholder="e.g. 1000" value={mintAmount} onChange={e => setMintAmount(e.target.value)} />
                </div>
              )}
              <button className="btn-primary" onClick={handleMint} disabled={loading || !mintTo || (mintModal.tokenType === 'ERC20' && !mintAmount)}>
                {loading ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><span className="spinner"></span> Minting...</span> : `Mint ${mintModal.tokenType === 'ERC721' ? 'NFT' : mintAmount + ' ' + mintModal.symbol}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Burn Modal ── */}
      {burnModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="card" style={{ width: '100%', maxWidth: 460 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontWeight: 800, fontSize: 20, color: 'var(--red)' }}>🔥 Burn {burnModal.symbol}</h3>
              <button onClick={() => setBurnModal(null)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 20 }}>✕</button>
            </div>
            <div style={{ background: 'rgba(255,77,77,0.07)', border: '1px solid rgba(255,77,77,0.2)', borderRadius: 8, padding: 12, marginBottom: 16, fontSize: 13, color: 'var(--red)' }}>
              ⚠️ This action is irreversible. Burned tokens cannot be recovered.
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {burnModal.tokenType === 'ERC20' ? (
                <div>
                  <label className="label">Amount to Burn</label>
                  <input className="prynter-input" type="number" placeholder="e.g. 500" value={burnAmount} onChange={e => setBurnAmount(e.target.value)} />
                </div>
              ) : (
                <div>
                  <label className="label">Token ID to Burn</label>
                  <input className="prynter-input" type="number" placeholder="e.g. 0" value={burnTokenId} onChange={e => setBurnTokenId(e.target.value)} />
                </div>
              )}
              <button
                onClick={handleBurn}
                disabled={loading || (burnModal.tokenType === 'ERC20' && !burnAmount) || (burnModal.tokenType === 'ERC721' && burnTokenId === '')}
                style={{ background: 'var(--red)', color: '#fff', border: 'none', borderRadius: 6, padding: '14px 28px', fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 15, cursor: 'pointer', opacity: loading ? 0.5 : 1, width: '100%' }}
              >
                {loading ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><span className="spinner" style={{ borderTopColor: '#fff' }}></span> Burning...</span> : '🔥 Confirm Burn'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Footer ── */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '24px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 80, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 18 }}>🖨️</span>
          <span style={{ fontWeight: 700 }}>PRYNTER</span>
          <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>· Built on Robinhood Chain Testnet</span>
        </div>
        <div style={{ display: 'flex', gap: 16, fontFamily: 'Space Mono, monospace', fontSize: 12, color: 'var(--text-secondary)' }}>
          <a href="https://explorer.testnet.chain.robinhood.com" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Explorer ↗</a>
          <a href="https://docs.robinhood.com/chain" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Docs ↗</a>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
