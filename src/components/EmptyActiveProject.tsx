import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../design-system/components/Button';
import { EmptyState } from '../design-system/components/Feedback';
import { ROUTES } from '../router/routes';
import { useProject } from '../context/ProjectContext';

type EmptyActiveProjectProps = {
  language: string;
  description: string;
  title?: string;
  illustration?: React.ReactNode;
};

export const EmptyActiveProject: React.FC<EmptyActiveProjectProps> = ({
  language,
  description,
  title,
  illustration,
}) => {
  const navigate = useNavigate();
  const { user } = useProject();
  const ar = language === 'ar';
  const canCreate = Boolean(user?.permissions?.includes('projects.create'));
  return (
    <EmptyState
      illustration={illustration}
      title={title ?? (canCreate
        ? (ar ? 'ابدأ بمشروع بحثي' : 'Start a research project')
        : (ar ? 'لا يوجد مشروع نشط' : 'No active project'))}
      description={canCreate
        ? description
        : (ar ? 'دور المشاهدة لا ينشئ مشروعًا. افتح مشروعًا أُضيفت إليه أو اطلب دعوة كباحث.' : 'The viewer role cannot create a project. Open a project you were added to, or ask to be invited as a researcher.')}
      actionButton={
        canCreate ? (
          <Button type="button" variant="primary" size="sm" onClick={() => navigate(ROUTES.PATHS)}>
            {ar ? 'اختيار مسار البحث' : 'Choose a research path'}
          </Button>
        ) : undefined
      }
    />
  );
};
