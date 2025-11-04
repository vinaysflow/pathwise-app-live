import { useState, useCallback, useEffect } from 'react';
import { EssayManager } from '../core/EssayManager';
import { EssayAnalyzer } from '../core/EssayAnalyzer';
import { Essay, EssayAnalysis } from '../types';

export function useEssays() {
  const [manager] = useState(() => new EssayManager());
  const [analyzer] = useState(() => new EssayAnalyzer());
  const [essays, setEssays] = useState<Essay[]>([]);

  useEffect(() => {
    setEssays(manager.getAllEssays());
  }, [manager]);

  const refresh = useCallback(() => {
    setEssays(manager.getAllEssays());
  }, [manager]);

  const createEssay = useCallback((data: Parameters<typeof manager.createEssay>[0]) => {
    const essay = manager.createEssay(data);
    refresh();
    return essay;
  }, [manager, refresh]);

  const updateEssay = useCallback((id: string, updates: Partial<Essay>) => {
    const essay = manager.updateEssay(id, updates);
    refresh();
    return essay;
  }, [manager, refresh]);

  const deleteEssay = useCallback((id: string) => {
    const result = manager.deleteEssay(id);
    refresh();
    return result;
  }, [manager, refresh]);

  const analyzeEssay = useCallback((content: string, wordLimit?: number): EssayAnalysis => {
    return analyzer.analyze(content, wordLimit);
  }, [analyzer]);

  const getStatistics = useCallback(() => {
    return manager.getStatistics();
  }, [manager]);

  const getVersions = useCallback((essayId: string) => {
    return manager.getVersions(essayId);
  }, [manager]);

  const restoreVersion = useCallback((essayId: string, versionNumber: number) => {
    const essay = manager.restoreVersion(essayId, versionNumber);
    refresh();
    return essay;
  }, [manager, refresh]);

  return {
    essays,
    createEssay,
    updateEssay,
    deleteEssay,
    analyzeEssay,
    getStatistics,
    getVersions,
    restoreVersion,
    refresh
  };
}
