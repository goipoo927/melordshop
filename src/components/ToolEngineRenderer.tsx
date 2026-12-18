import React, { Suspense, lazy } from 'react';
import type { ToolCategory, ToolDefinition, ToolId, VariantId } from '../utils/toolsCatalog';
import type { AppLanguage } from '../utils/i18n';
import type { SavedVideo } from '../utils/creationsStore';
import type { GameProgressDoc } from '../utils/firebaseClient';
import type { GeneratedImageRecord } from './tools/PictureStudioTool';
import type { YouTubeVideoItem } from './tools/YouTubeFinderTool';
import type { GameResultPayload } from './tools/GamesHubTool';
import type { WorkspaceHandoffPayload } from './tools/DynamicAiTool';
import { PlatformAssistant } from './PlatformAssistant';

const FallingSandTool = lazy(() =>
  import('./tools/FallingSandTool').then((m) => ({ default: m.FallingSandTool }))
);
const ChatSimulatorTool = lazy(() =>
  import('./tools/ChatSimulatorTool').then((m) => ({ default: m.ChatSimulatorTool }))
);
const DystopiaTool = lazy(() =>
  import('./tools/DystopiaTool').then((m) => ({ default: m.DystopiaTool }))
);
const MurderMysteryTool = lazy(() =>
  import('./tools/MurderMysteryTool').then((m) => ({ default: m.MurderMysteryTool }))
);
const CreativeGeneratorsTool = lazy(() =>
  import('./tools/CreativeGeneratorsTool').then((m) => ({ default: m.CreativeGeneratorsTool }))
);
const PictureStudioTool = lazy(() =>
  import('./tools/PictureStudioTool').then((m) => ({ default: m.PictureStudioTool }))
);
const YouTubeFinderTool = lazy(() =>
  import('./tools/YouTubeFinderTool').then((m) => ({ default: m.YouTubeFinderTool }))
);
const GamesHubTool = lazy(() =>
  import('./tools/GamesHubTool').then((m) => ({ default: m.GamesHubTool }))
);
const SimulationsTool = lazy(() =>
  import('./tools/SimulationsTool').then((m) => ({ default: m.SimulationsTool }))
);
const AudioStudioTool = lazy(() =>
  import('./tools/AudioStudioTool').then((m) => ({ default: m.AudioStudioTool }))
);
const DevToolsSuite = lazy(() =>
  import('./tools/DevToolsSuite').then((m) => ({ default: m.DevToolsSuite }))
);
const DynamicAiTool = lazy(() =>
  import('./tools/DynamicAiTool').then((m) => ({ default: m.DynamicAiTool }))
);
const Medical3DSimulatorTool = lazy(() =>
  import('./tools/Medical3DSimulatorTool').then((m) => ({ default: m.Medical3DSimulatorTool }))
);
const VoxelWorldTool = lazy(() =>
  import('./tools/VoxelWorldTool').then((m) => ({ default: m.VoxelWorldTool }))
);
const TimeTravelEarthTool = lazy(() =>
  import('./tools/TimeTravelEarthTool').then((m) => ({ default: m.TimeTravelEarthTool }))
);
const WorldMapExplorerTool = lazy(() =>
  import('./tools/WorldMapExplorerTool').then((m) => ({ default: m.WorldMapExplorerTool }))
);
const AcademyProTool = lazy(() =>
  import('./tools/AcademyProTool').then((m) => ({ default: m.AcademyProTool }))
);
const GlobalLibraryTool = lazy(() =>
  import('./tools/GlobalLibraryTool').then((m) => ({ default: m.GlobalLibraryTool }))
);
const DocumentStudioTool = lazy(() =>
  import('./tools/DocumentStudioTool').then((m) => ({ default: m.DocumentStudioTool }))
);
const WhiteboardTool = lazy(() =>
  import('./tools/WhiteboardTool').then((m) => ({ default: m.WhiteboardTool }))
);
const UtilitiesProSuite = lazy(() =>
  import('./tools/UtilitiesProSuite').then((m) => ({ default: m.UtilitiesProSuite }))
);
const ProWorkspaceToolsSuite = lazy(() =>
  import('./tools/ProWorkspaceToolsSuite').then((m) => ({ default: m.ProWorkspaceToolsSuite }))
);
const MSPaintStudioTool = lazy(() =>
  import('./tools/MSPaintStudioTool').then((m) => ({ default: m.MSPaintStudioTool }))
);
const ProductFinderTool = lazy(() =>
  import('./tools/ProductFinderTool').then((m) => ({ default: m.ProductFinderTool }))
);
const MathGraphingStudioTool = lazy(() =>
  import('./tools/MathGraphingStudioTool').then((m) => ({ default: m.MathGraphingStudioTool }))
);

interface ToolEngineRendererProps {
  tool: ToolDefinition;
  catalog?: ToolDefinition[];
  variant: VariantId;
  lang?: AppLanguage;
  handoffPayload?: WorkspaceHandoffPayload | null;
  cloudImageHistory?: GeneratedImageRecord[];
  cloudWatchlist?: SavedVideo[];
  cloudGameStats?: Record<string, GameProgressDoc>;
  onSaveCreation: (title: string, summary: string) => void;
  onImageGenerated?: (item: GeneratedImageRecord) => void;
  onSaveWatchlistVideo?: (video: YouTubeVideoItem) => void;
  onRemoveWatchlistVideo?: (videoId: string) => void;
  onGameResult?: (result: GameResultPayload) => void;
  onSendToTool?: (targetToolId: ToolId, payload: WorkspaceHandoffPayload) => void;
  onOpenSplitWith?: (secondaryToolId: ToolId, payload?: WorkspaceHandoffPayload) => void;
  onOpenTool?: (id: ToolId) => void;
  onSelectCategory?: (category: ToolCategory) => void;
  onQuestionAsked?: (question: string) => void;
}

export const ToolEngineRenderer: React.FC<ToolEngineRendererProps> = ({
  tool,
  catalog = [],
  variant,
  lang = 'en',
  handoffPayload,
  cloudImageHistory,
  cloudWatchlist,
  cloudGameStats,
  onSaveCreation,
  onImageGenerated,
  onSaveWatchlistVideo,
  onRemoveWatchlistVideo,
  onGameResult,
  onSendToTool,
  onOpenSplitWith,
  onOpenTool,
  onSelectCategory,
  onQuestionAsked,
}) => {
  const isDark = variant === 'midnight';

  const renderBody = () => {
    switch (tool.engineType) {
      case 'falling-sand':
        return <FallingSandTool variant={variant} onSaveCreation={onSaveCreation} />;
      case 'simulation':
        return <SimulationsTool preset={tool.enginePreset} variant={variant} />;
      case 'game': {
        const gamePreset = tool.enginePreset ?? '2048';
        return (
          <GamesHubTool
            preset={gamePreset}
            variant={variant}
            cloudBestScore={cloudGameStats?.[gamePreset]?.bestScore}
            onSaveCreation={onSaveCreation}
            onGameResult={onGameResult}
          />
        );
      }
      case 'mystery':
        return <MurderMysteryTool variant={variant} onSaveCreation={onSaveCreation} />;
      case 'dystopia':
        return <DystopiaTool variant={variant} onSaveCreation={onSaveCreation} />;
      case 'chat':
        return (
          <ChatSimulatorTool
            mode={(tool.enginePreset as 'celebrity' | 'date' | 'debate' | 'tutor') ?? 'celebrity'}
            variant={variant}
            onSaveCreation={onSaveCreation}
          />
        );
      case 'picture-studio':
        return (
          <PictureStudioTool
            preset={tool.enginePreset}
            variant={variant}
            cloudImageHistory={cloudImageHistory}
            onSaveCreation={onSaveCreation}
            onImageGenerated={onImageGenerated}
          />
        );
      case 'youtube':
        return (
          <YouTubeFinderTool
            preset={tool.enginePreset}
            variant={variant}
            lang={lang}
            cloudWatchlist={cloudWatchlist}
            onSaveCreation={onSaveCreation}
            onSaveWatchlistVideo={onSaveWatchlistVideo}
            onRemoveWatchlistVideo={onRemoveWatchlistVideo}
          />
        );
      case 'audio':
        return <AudioStudioTool preset={tool.enginePreset} variant={variant} />;
      case 'dev-utility':
        return <DevToolsSuite preset={tool.enginePreset} variant={variant} />;
      case 'creative-json':
        return <CreativeGeneratorsTool toolId={tool.id} variant={variant} onSaveCreation={onSaveCreation} />;
      case 'medical-3d':
        return <Medical3DSimulatorTool variant={variant} onSaveCreation={onSaveCreation} />;
      case 'voxel-world':
        return <VoxelWorldTool variant={variant} onSaveCreation={onSaveCreation} />;
      case 'time-travel-earth':
        return <TimeTravelEarthTool variant={variant} onSaveCreation={onSaveCreation} />;
      case 'world-map':
        return <WorldMapExplorerTool variant={variant} onSaveCreation={onSaveCreation} />;
      case 'academy':
        return <AcademyProTool preset={tool.enginePreset} variant={variant} onSaveCreation={onSaveCreation} />;
      case 'library':
        return (
          <GlobalLibraryTool
            variant={variant}
            onSaveCreation={onSaveCreation}
            onSendToTool={onSendToTool}
          />
        );
      case 'document-studio':
        return (
          <DocumentStudioTool
            variant={variant}
            initialHandoff={handoffPayload}
            onSaveCreation={onSaveCreation}
          />
        );
      case 'whiteboard':
        return <WhiteboardTool variant={variant} onSaveCreation={onSaveCreation} />;
      case 'utility-pro':
        return <UtilitiesProSuite preset={tool.enginePreset} variant={variant} onSaveCreation={onSaveCreation} />;
      case 'pro-suite':
        return <ProWorkspaceToolsSuite preset={tool.enginePreset} variant={variant} onSaveCreation={onSaveCreation} />;
      case 'ms-paint':
        return <MSPaintStudioTool variant={variant} onSaveCreation={onSaveCreation} />;
      case 'shopping-finder':
        return <ProductFinderTool variant={variant} onSaveCreation={onSaveCreation} />;
      case 'math-studio':
        return <MathGraphingStudioTool variant={variant} onSaveCreation={onSaveCreation} />;
      case 'ai-assistant':
        return (
          <PlatformAssistant
            open
            embedded
            variant={variant}
            catalog={catalog}
            activeTool={tool}
            onClose={() => {}}
            onOpenTool={(id) => onOpenTool?.(id)}
            onSelectCategory={(cat) => onSelectCategory?.(cat)}
            onQuestionAsked={onQuestionAsked}
          />
        );
      case 'ai-parametric':
      default:
        return (
          <DynamicAiTool
            tool={tool}
            variant={variant}
            initialHandoffText={handoffPayload?.text}
            onSaveCreation={onSaveCreation}
            onSendToTool={onSendToTool}
            onOpenSplitWith={onOpenSplitWith}
          />
        );
    }
  };

  return (
    <Suspense
      fallback={
        <div className={`py-12 text-center text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
          Loading {tool.title}...
        </div>
      }
    >
      {renderBody()}
    </Suspense>
  );
};
