import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useFlashcardsLogic } from '@/features/flashcards/hooks/useFlashcardsLogic';
import FlashcardItem from '@/features/flashcards/components/FlashcardItem';
import RatingButtons from '@/features/flashcards/components/RatingButtons';
import FlashcardControls from '@/features/flashcards/components/FlashcardControls';
import PageContainer from '@/components/layout/PageContainer';
import CollapsibleSection from '@/components/CollapsibleSection';
import VoiceSettings from '@/components/VoiceSettings';
import ModuleIntro from '@/components/ModuleIntro';
import RoleScopeTabs from '@/components/RoleScopeTabs';
import CategoryChips, { emojiForCategory } from '@/components/CategoryChips';
import { Square2StackIcon } from '@heroicons/react/24/outline';

const FlashcardsSession: React.FC<{ reviewMode: boolean }> = ({ reviewMode }) => {
  const [showWelcome, setShowWelcome] = useState(!reviewMode);
  const { state, actions } = useFlashcardsLogic(reviewMode);
  const title = reviewMode ? 'Repasos de hoy' : 'Flashcards';

  if (showWelcome) {
    return (
      <PageContainer>
        <ModuleIntro
          title="Módulo de Flashcards"
          description="Memoriza vocabulario y frases de forma rápida y efectiva con tarjetas interactivas. Ideal para repasar términos clave del sector hostelero."
          icon={Square2StackIcon}
          onStart={() => setShowWelcome(false)}
          stats={[
            { label: 'Tarjetas', value: state.filteredFrases.length },
            { label: 'Categorías', value: state.categories.length },
            { label: 'Método', value: 'Repetición' }
          ]}
        />
      </PageContainer>
    );
  }

  if (!state.frasesLoaded) {
    return (
      <PageContainer title={title}>
        <div className="flex flex-col items-center justify-center p-20" role="status" aria-live="polite">
          <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-tertiary">Cargando vocabulario...</p>
        </div>
      </PageContainer>
    );
  }

  if (reviewMode && !state.currentPhrase) {
    return (
      <PageContainer title={title}>
        <div className="text-center py-20 px-4 max-w-md mx-auto space-y-6" role="status">
          <p className="text-2xl font-black text-primary">
            {state.ratedCount > 0 ? '¡Has terminado los repasos de hoy!' : 'Hoy no tienes repasos pendientes.'}
          </p>
          <p className="text-tertiary">
            Cada frase volverá justo antes de que se te olvide. Mientras tanto, puedes practicar frases nuevas.
          </p>
          <Link
            to="/flashcards"
            className="inline-block bg-accent text-on-accent px-8 py-3 rounded-2xl font-bold shadow-lg hover:brightness-110 transition-all"
          >
            Practicar más tarjetas
          </Link>
        </div>
      </PageContainer>
    );
  }

  if (!reviewMode && state.filteredFrases.length === 0) {
    return (
      <PageContainer title="Flashcards">
        <div className="text-center py-20 px-4">
          <div className="max-w-md mx-auto">
            <RoleScopeTabs role={state.selectedRole} scope={state.scope} onChange={actions.setScope} />
          </div>
          <p className="text-xl text-tertiary mb-6 font-medium">
            No hay tarjetas disponibles para esta selección.
          </p>
          <button
            onClick={() => actions.setSelectedCategory('all')}
            className="bg-accent text-on-accent px-8 py-3 rounded-2xl font-bold shadow-lg hover:brightness-110 active:scale-95 transition-all"
            aria-label="Volver a mostrar todas las categorías"
          >
            Ver todas las categorías
          </button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer title={title}>
      <div className="max-w-md mx-auto w-full flex flex-col items-center animate-fade-in">
        {!reviewMode && <div className="w-full">
          <RoleScopeTabs role={state.selectedRole} scope={state.scope} onChange={actions.setScope} />
        </div>}
        {!reviewMode && <div className="w-full mb-8">
          <span className="block text-xs uppercase tracking-widest text-tertiary mb-1 font-bold">
            Categoría
          </span>
          <CategoryChips
            ariaLabel="Filtrar por categoría"
            value={state.selectedCategory}
            onChange={actions.setSelectedCategory}
            options={[
              { value: 'all', label: 'Todas', emoji: '🌐' },
              ...state.categories.map((c) => ({ value: c, label: c, emoji: emojiForCategory(c) })),
            ]}
          />
        </div>}

        <div className="w-full mb-6 relative perspective-1000">
          {state.currentPhrase && (
            <FlashcardItem
              // Se monta de nuevo en cada valoración: así no se ve la respuesta siguiente al girar.
              key={`${state.currentPhrase.id}-${state.ratedCount}`}
              phrase={state.currentPhrase}
              isFlipped={state.isFlipped}
              onFlip={actions.handleFlip}
              focusOnMount={state.ratedCount > 0}
              targetLanguage={state.targetLanguage}
              phraseSettings={state.phraseSettings}
            />
          )}
        </div>

        <div className="w-full min-h-16 sm:min-h-20 mb-6 flex items-center justify-center">
          {state.isFlipped ? (
            <RatingButtons onRate={actions.handleRate} />
          ) : (
            <p className="text-sm text-tertiary text-center">Gira la tarjeta y di si te la sabías.</p>
          )}
        </div>
        <p className="mb-6 text-sm font-medium text-secondary text-center" role="status">
          {state.lastRatingMessage}
        </p>

        {!reviewMode && (
          <FlashcardControls
            onNext={actions.handleNext}
            onPrev={actions.handlePrev}
            onShuffle={actions.handleShuffle}
          />
        )}

        <div className="w-full">
          <CollapsibleSection title="Ajustes de Voz">
            <VoiceSettings
              settings={state.phraseSettings}
              onSettingChange={actions.setPhraseSetting}
              showTitle={false}
            />
          </CollapsibleSection>
        </div>

        <div 
          className="mt-8 text-center text-tertiary text-xs font-bold uppercase tracking-widest"
          role="status"
          aria-live="polite"
        >
          {reviewMode
            ? `Te ${state.remaining === 1 ? 'queda 1 frase' : `quedan ${state.remaining} frases`}`
            : `Tarjeta ${state.currentPhraseIndex + 1} de ${state.totalFrases}`}
        </div>
      </div>
    </PageContainer>
  );
};

const Flashcards: React.FC = () => {
  const [searchParams] = useSearchParams();
  const reviewMode = searchParams.get('repaso') === 'hoy';
  return <FlashcardsSession key={reviewMode ? 'repaso' : 'libre'} reviewMode={reviewMode} />;
};

export default Flashcards;
