import {useContext} from 'react';
import {JournalContext} from '@/journals/JournalContext';
import {useJournalCatalog} from '@/journals/useJournalCatalog';
import TradePanel from '@/components/journal/TradePanel';
import {createTrade,updateTrade,deleteTrade} from '@/api/trades.api';

// Project the chosen origin from JournalProvider into the existing entry UI.
// This is not a second scope store; the global header remains All journals.
export default function GlobalTradeEditor({journal,trade,onClose}) {
  const context=useContext(JournalContext);
  return <JournalContext.Provider value={{...context,activeJournal:journal,activeWorkspace:journal}}><Editor journal={journal} trade={trade} onClose={onClose}/></JournalContext.Provider>;
}
function Editor({journal,trade,onClose}) {
  const catalog=useJournalCatalog(journal.id);
  return <TradePanel open mode={trade?'edit':'create'} trade={trade} journalId={journal.id} catalog={catalog} defaultUnit={journal.display_unit ?? 'R'} onClose={onClose}
    onSave={(payload,savedId)=>trade||savedId ? updateTrade(journal.id,savedId??trade.id,payload) : createTrade(journal.id,payload)}
    onDelete={id=>deleteTrade(journal.id,id)}/>;
}
