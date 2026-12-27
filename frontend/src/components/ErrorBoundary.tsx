import { Component, type ReactNode } from "react";
export default class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main role="alert" className="mx-auto max-w-lg p-8">
        <h2>We couldn’t open this page</h2>
        <p>Reload the page to try again. Unsaved edits will be lost.</p>
        <button className="btn mt-4" onClick={() => window.location.reload()}>
          Reload
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
