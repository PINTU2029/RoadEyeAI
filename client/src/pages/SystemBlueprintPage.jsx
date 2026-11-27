import { motion } from "framer-motion";
import { Cpu, Server, Shield, Zap, Globe, Database, Network } from "lucide-react";

export function SystemBlueprintPage() {
  const specs = [
    { 
      icon: <Globe className="text-blue-400" />, 
      title: "Frontend Layer", 
      desc: "Isolated React architecture integrating with backend via secure API adapters and WebSocket streams." 
    },
    { 
      icon: <Cpu className="text-purple-400" />, 
      title: "AI Engine", 
      desc: "Computer vision and predictive modeling for real-time traffic flow analysis and risk assessment." 
    },
    { 
      icon: <Server className="text-emerald-400" />, 
      title: "Backend Core", 
      desc: "Node.js orchestration handling async validation, citizen reporting flows, and R2 media storage." 
    },
    { 
      icon: <Shield className="text-amber-400" />, 
      title: "Security & Trust", 
      desc: "JWT rotation, role-based access control, and citizen trust scoring for verified incident reporting." 
    }
  ];

  return (
    <section className="stack">
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 className="display-font" style={{ margin: 0, fontSize: '1.8rem' }}>System Architecture</h2>
        <p style={{ color: 'var(--text-muted)', margin: '0.25rem 0 0' }}>Technical blueprint and core build decisions</p>
      </div>

      <div className="grid">
        {specs.map((spec, idx) => (
          <motion.article 
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="card glass"
            style={{ padding: '2rem' }}
          >
            <div style={{ 
              background: 'rgba(255,255,255,0.03)', 
              width: '48px', 
              height: '48px', 
              borderRadius: '12px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              marginBottom: '1.5rem',
              border: '1px solid rgba(255,255,255,0.05)'
            }}>
              {spec.icon}
            </div>
            <h3 className="display-font" style={{ margin: '0 0 0.75rem', fontSize: '1.2rem' }}>{spec.title}</h3>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>{spec.desc}</p>
          </motion.article>
        ))}
      </div>

      <motion.article 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="card" 
        style={{ 
          marginTop: '1rem', 
          background: 'linear-gradient(135deg, var(--bg-card), var(--bg-accent))',
          padding: '2.5rem',
          display: 'flex',
          gap: '2rem',
          alignItems: 'center'
        }}
      >
        <div style={{ background: 'var(--primary)', padding: '1.5rem', borderRadius: '20px', boxShadow: '0 0 30px var(--primary-glow)' }}>
          <Network size={40} color="white" />
        </div>
        <div>
          <h3 className="display-font" style={{ margin: '0 0 0.5rem' }}>Detailed Production Blueprint</h3>
          <p style={{ margin: 0, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Explore the full technical documentation including sequence diagrams, MongoDB schemas, and AI integration flows.
          </p>
          <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
            <code style={{ background: 'rgba(0,0,0,0.3)', padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.85rem', color: 'var(--primary)' }}>
              client/ARCHITECTURE.md
            </code>
          </div>
        </div>
      </motion.article>
    </section>
  );
}
