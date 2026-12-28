/** Shown when a page crashes, or fails to load after a new version is deployed. */
export default function PageError() {
  return <div className="state section" role="alert"><h1>Something broke</h1><p>Reload the page to try again.</p><button className="btn" onClick={() => window.location.reload()}>Reload</button></div>;
}
