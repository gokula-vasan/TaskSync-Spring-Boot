import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, BriefcaseBusiness, CalendarDays, Plus, Search, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import { projectApi } from '../../api/projectApi';
import { teamApi } from '../../api/teamApi';
import { queryKeys, PROJECT_STATUSES } from '../../constants';
import { useAuth } from '../../context/AuthContext';
import { canManage, formatDate, getApiError } from '../../utils/format';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Modal, PageHeader, ProgressBar, Select, Textarea } from '../../components/ui';

const schema = z.object({ teamId: z.string().min(1, 'Choose a team'), name: z.string().trim().min(1, 'Project name is required').max(160), description: z.string().max(2000).optional(), status: z.enum(PROJECT_STATUSES), startDate: z.string().optional(), deadline: z.string().optional() }).refine((value) => !value.startDate || !value.deadline || value.deadline >= value.startDate, { path: ['deadline'], message: 'Deadline must be on or after the start date' });

function ProjectForm({ teams, initial, onSubmit, onCancel, pending }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: initial || { teamId: '', name: '', description: '', status: 'PLANNED', startDate: '', deadline: '' } });
  return <form onSubmit={handleSubmit((values) => onSubmit({ ...values, teamId: Number(values.teamId), startDate: values.startDate || null, deadline: values.deadline || null }))}>
    <div className="form-grid"><Field label="Team" required error={errors.teamId?.message}><Select {...register('teamId')}><option value="">Choose a team</option>{teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}</Select></Field><Field label="Project status"><Select {...register('status')}>{PROJECT_STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</Select></Field><Field label="Project name" required error={errors.name?.message} className="field-full"><Input autoFocus placeholder="e.g. Customer onboarding" maxLength={160} {...register('name')} /></Field><Field label="Description" error={errors.description?.message} className="field-full"><Textarea placeholder="What will this project achieve?" maxLength={2000} {...register('description')} /></Field><Field label="Start date"><Input type="date" {...register('startDate')} /></Field><Field label="Deadline" error={errors.deadline?.message}><Input type="date" {...register('deadline')} /></Field></div>
    <div className="form-actions"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={pending}>{pending ? 'Saving…' : initial ? 'Save changes' : <><Plus size={15} /> Create project</>}</Button></div>
  </form>;
}

export default function ProjectsPage() {
  const { user } = useAuth();
  const client = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const [manualOpen, setManualOpen] = useState(false);
  const open = manualOpen || Boolean(location.state?.openCreate);
  const [search, setSearch] = useState(new URLSearchParams(location.search).get('search') || '');
  const [status, setStatus] = useState('');
  const teamsQuery = useQuery({ queryKey: queryKeys.teams, queryFn: teamApi.list });
  const teams = teamsQuery.data || [];
  const memberQueries = useQueries({ queries: teams.map((team) => ({ queryKey: queryKeys.members(team.id), queryFn: () => teamApi.members(team.id) })) });
  const manageableTeams = teams.filter((team, index) => canManage(memberQueries[index]?.data?.find((member) => member.userId === user?.id)?.role));
  const projectsQuery = useQuery({ queryKey: queryKeys.projects, queryFn: projectApi.list });
  const projects = useMemo(() => projectsQuery.data || [], [projectsQuery.data]);
  const create = useMutation({ mutationFn: projectApi.create, onSuccess: (project) => { client.invalidateQueries({ queryKey: queryKeys.projects }); client.invalidateQueries({ queryKey: queryKeys.teamProjects(project.teamId) }); setManualOpen(false); toast.success('Project created'); navigate(`/projects/${project.id}`); }, onError: (error) => toast.error(getApiError(error)) });
  const filtered = useMemo(() => projects.filter((project) => (!status || project.status === status) && `${project.name} ${project.description || ''}`.toLowerCase().includes(search.trim().toLowerCase())), [projects, search, status]);
  if (projectsQuery.isLoading || teamsQuery.isLoading) return <LoadingState />;
  if (projectsQuery.isError || teamsQuery.isError) return <ErrorState message="Projects or team access could not be loaded." onRetry={() => { projectsQuery.refetch(); teamsQuery.refetch(); }} />;
  const teamsStillLoading = memberQueries.some((query) => query.isLoading);
  return <>
    <PageHeader eyebrow="PLAN THE WORK" title="Projects" description="Turn team goals into clear, trackable work." actions={<Button onClick={() => setManualOpen(true)}><Plus size={16} /> New project</Button>} />
    <div className="toolbar"><div className="toolbar-search"><Search size={15} /><Input aria-label="Search projects" placeholder="Search projects…" value={search} onChange={(event) => setSearch(event.target.value)} /></div><Select aria-label="Filter projects by status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All project statuses</option>{PROJECT_STATUSES.map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}</Select><span className="toolbar-count">{projects.length} projects</span></div>
    {filtered.length ? <div className="entity-grid">{filtered.map((project) => { const team = teams.find((item) => item.id === project.teamId); return <Link className="entity-card project-card" to={`/projects/${project.id}`} key={project.id}>
      <div className="entity-card-top"><span className="entity-icon"><BriefcaseBusiness size={17} /></span><Badge value={project.status}>{project.status.replaceAll('_', ' ')}</Badge></div><h3>{project.name}</h3><p>{project.description || `Project in ${team?.name || 'your team'}.`}</p><div className="project-card-progress"><div className="entity-card-bottom"><span>{team?.name || 'Team project'}</span><span>{project.completionPercentage ?? 0}%</span></div><ProgressBar value={project.completionPercentage} label={`${project.name} progress`} /></div><div className="entity-card-bottom project-date"><span>{project.deadline ? <><CalendarDays size={12} /> Due {formatDate(project.deadline)}</> : 'No deadline'}</span><ArrowUpRight size={14} />
      </div>
    </Link>; })}</div> : <section className="panel"><EmptyState icon={SlidersHorizontal} title={projects.length ? 'No matching projects' : 'Start with a project'} description={projects.length ? 'Try changing your search or status filter.' : 'Projects are owned by a team. Create one when you are an owner or leader.'} action={!projects.length && <Button onClick={() => setManualOpen(true)}><Plus size={15} /> New project</Button>} /></section>}
    <Modal open={open} onClose={() => { setManualOpen(false); if (location.state?.openCreate) navigate(location.pathname, { replace: true, state: null }); }} title="Create a project" description="Choose a team you lead and give this project a clear name." size="lg">
      {teamsStillLoading ? <LoadingState compact label="Checking your team permissions…" /> : manageableTeams.length ? <ProjectForm teams={manageableTeams} onSubmit={(payload) => create.mutate(payload)} onCancel={() => { setManualOpen(false); if (location.state?.openCreate) navigate(location.pathname, { replace: true, state: null }); }} pending={create.isPending} /> : <div><EmptyState icon={BriefcaseBusiness} title="No team you can manage" description="Only team owners and leaders can create projects. Ask a team owner to update your role." /><div className="form-actions"><Button variant="secondary" onClick={() => { setManualOpen(false); if (location.state?.openCreate) navigate(location.pathname, { replace: true, state: null }); }}>Close</Button></div></div>}
    </Modal>
  </>;
}
