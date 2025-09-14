import { createContext, useContext } from 'react';

type QuickActionsController = {
  open: () => void;
  close: () => void;
  toggle: () => void;
  isOpen: boolean;
};

const QuickActionsContext = createContext<QuickActionsController>({
  open: () => {},
  close: () => {},
  toggle: () => {},
  isOpen: false,
});

export const useQuickActions = () => useContext(QuickActionsContext);
export const QuickActionsProvider = QuickActionsContext.Provider;
