export default function POSLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50" style={{ background: 'var(--bg-primary)' }}>
      {children}
    </div>
  );
}
