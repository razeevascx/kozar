import Link from "next/link";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";
import Logo from "@/components/ui/Logo";

export default function Home() {
  return (
    <div className="landing">
      <header className="site-header container"><Brand /><nav aria-label="Main navigation"><a href="#how-it-works">How it works</a><ThemeSwitcher /><Link href="/dashboard" className="nav-signin">Sign in <Icon name="arrow" /></Link></nav></header>
      <main>
        <section className="hero container">
          <div className="hero-copy"><span className="eyebrow"><span className="status-dot" /> YOUR PERSONAL MCP GATEWAY</span><h1>Connect once.<br /><span>Bring your tools</span><br />everywhere.</h1><p>One home for your MCP servers. Connect your tools to Kozar, then give any AI client a single gateway URL.</p><div className="hero-actions"><Button href="/dashboard">Set up your gateway <Icon name="arrow" /></Button><a className="text-link" href="#how-it-works">See how it works</a></div><div className="hero-note"><Icon name="shield" /> Personal connections. Your control.</div></div>
          <div className="network-card" aria-label="AI clients connect to Kozar, which connects to your MCP servers">
            <div className="network-heading"><span>YOUR CONNECTED WORKSPACE</span><span className="small-label">ONE ENDPOINT</span></div>
            <div className="network-row"><span className="network-node"><span className="node-initial">AI</span>AI client</span><span className="network-line" /><span className="network-node"><span className="node-initial">AI</span>AI client</span></div>
            <div className="network-trunk" /><div className="network-hub"><Logo alt="" className="hub-symbol" /><div><strong>kozar.</strong><span>Your MCP gateway</span></div><span className="status-dot" /></div><div className="network-trunk" />
            <div className="network-servers">{["Code & projects", "Knowledge", "Your tools"].map((name) => <div className="server-node" key={name}><Icon name="server" /><span>{name}</span><small>MCP server</small></div>)}</div>
            <div className="network-footer"><Icon name="link" /><code>/api/mcp</code><span>One connection. All your tools.</span></div>
          </div>
        </section>
        <section id="how-it-works" className="how-section container"><div className="section-intro"><span className="eyebrow">LESS SETUP. MORE POSSIBILITY.</span><h2>Your tools follow you.</h2><p>Stop setting up the same servers in every new AI app.</p></div><div className="feature-grid"><Card><span className="feature-icon"><Icon name="plus" /></span><h3>Add your servers</h3><p>Connect remote MCP servers with an API key or their OAuth sign-in flow.</p><span className="step-number">01</span></Card><Card><span className="feature-icon"><Icon name="link" /></span><h3>Copy one gateway URL</h3><p>Point your AI clients to Kozar. Sign in with OAuth or use a gateway token.</p><span className="step-number">02</span></Card><Card><span className="feature-icon"><Icon name="grid" /></span><h3>Keep everything together</h3><p>Test connections, manage access, and use tools from all your connected servers.</p><span className="step-number">03</span></Card></div></section>
      </main>
      <footer className="site-footer container"><Brand /><span>One gateway for your AI workspace.</span><Link href="/dashboard">Open your workspace <Icon name="arrow" /></Link></footer>
    </div>
  );
}
