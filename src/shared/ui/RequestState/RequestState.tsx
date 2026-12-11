import { ReactNode } from 'react';

import { EmptyState } from 'shared/ui/EmptyState';
import { Skeleton } from 'shared/ui/Skeleton';

export const RequestState = ({
  pending,
  error,
  errorTitle,
  onRetry,
  children,
  loadingCards = 1,
}: {
  pending: boolean;
  error?: Error | null;
  errorTitle: string;
  onRetry: () => void;
  children: ReactNode;
  loadingCards?: number;
}) => {
  if (error) {
    return (
      <EmptyState
        title={errorTitle}
        description={error.message}
        action={{ label: 'Повторить', onClick: onRetry }}
      />
    );
  }
  if (pending) {
    return <Skeleton cards={loadingCards} />;
  }
  return children;
};
