import { Component } from 'react';
import type { ReactNode } from 'react';
import { appLog } from '../../lib/appLog';
import { ErrorScreen } from './ErrorScreen';

// 화면을 그리다가 난 오류를 잡는다. 없으면 React가 화면 전체를 지워 빈 화면만 남는다.
// React는 이 기능을 클래스로만 제공한다
export class ErrorBoundary extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null };

  static getDerivedStateFromError(error: unknown) {
    return { message: String(error) };
  }

  componentDidCatch(error: unknown) {
    appLog('error', 'render', String(error));
  }

  render() {
    const { message } = this.state;
    if (message === null) return this.props.children;
    return <ErrorScreen message={message} onRestart={() => window.location.reload()} />;
  }
}
