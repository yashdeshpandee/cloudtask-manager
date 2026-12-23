export const GITHUB_URL = 'https://github.com/yashdeshpandee/cloudtask-manager';
export const PORTFOLIO_URL = 'https://yash-deshpande-portfolio.vercel.app';

export default function Footer() {
  return (
    <footer className="footer">
      <span>
        Built by <a href={PORTFOLIO_URL}>Yash Deshpande</a> with React, Node.js, Express and PostgreSQL.
      </span>
      <span className="footer-links">
        <a href={GITHUB_URL} target="_blank" rel="noopener">View source on GitHub</a>
        <a href={PORTFOLIO_URL}>Back to portfolio</a>
      </span>
    </footer>
  );
}
