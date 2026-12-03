import type { ReactNode } from 'react';
import { EmptyStateArt, type EmptyArt } from './Illustrations';
import './brandak.css';

/* Gabarit Brandak "etat vide illustre" : illustration + titre + texte + action. */
interface EmptyStateProps {
  art: EmptyArt;
  title: string;
  text: string;
  action?: ReactNode;
}

export function EmptyState({ art, title, text, action }: EmptyStateProps) {
  return (
    <div className="empty-state" role="status">
      <EmptyStateArt kind={art} />
      <h4 className="empty-state__title">{title}</h4>
      <p className="empty-state__text">{text}</p>
      {action}
    </div>
  );
}
