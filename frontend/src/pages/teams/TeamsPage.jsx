import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, Search, Users, ArrowUpRight, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { teamApi } from '../../api/teamApi';
import { queryKeys } from '../../constants';
import { useAuth } from '../../context/AuthContext';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Modal, PageHeader, Textarea } from '../../components/ui';
import { getApiError } from '../../utils/format';

const schema = z.object({ name: z.string().trim().min(1, 'Team name is required').max(120), description: z.string().max(1000).optional() });

function TeamForm({ onSubmit, onCancel, pending }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', description: '' } });
  return <form onSubmit={handleSubmit(onSubmit)}><div className="form-stack"><Field label="Team name" required error={errors.name?.message}><Input autoFocus placeholder="e.g. Product design" {...register('name')} /></Field><Field label="Description" error={errors.description?.message}><Textarea placeholder="What this team is working on" maxLength={1000} {...register('description')} /></Field></div><div className="form-actions"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={pending}><Plus size={15} /> Create team</Button></div></form>;
}

export default function TeamsPage() {
  const { user } = useAuth();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const teamsQuery = useQuery({ queryKey: queryKeys.teams, queryFn: teamApi.list });
  const teams = teamsQuery.data || [];
  const memberQueries = useQueries({ queries: teams.map((team) => ({ queryKey: queryKeys.members(team.id), queryFn: () => teamApi.members(team.id) })) });
  const create = useMutation({ mutationFn: teamApi.create, onSuccess: () => { toast.success('Team created'); client.invalidateQueries({ queryKey: queryKeys.teams }); setOpen(false); }, onError: (error) => toast.error(getApiError(error)) });
  const filtered = teams.filter((team) => `${team.name} ${team.description || ''}`.toLowerCase().includes(search.trim().toLowerCase()));
  if (teamsQuery.isLoading) return <LoadingState />;
  if (teamsQuery.isError) return <ErrorState message="Your teams could not be loaded." onRetry={() => teamsQuery.refetch()} />;
  return <>
    <PageHeader eyebrow="YOUR PEOPLE" title="Teams" description="The people and groups behind your best work." actions={<Button onClick={() => setOpen(true)}><Plus size={16} /> New team</Button>} />
    <div className="toolbar"><div className="toolbar-search"><Search size={15} /><Input aria-label="Search teams" placeholder="Search teams…" value={search} onChange={(event) => setSearch(event.target.value)} /></div><span className="toolbar-count">{teams.length} {teams.length === 1 ? 'team' : 'teams'}</span></div>
    {filtered.length ? <div className="entity-grid">{filtered.map((team) => { const members = memberQueries.find((query, index) => teams[index]?.id === team.id)?.data || []; const myRole = members.find((member) => member.userId === user?.id)?.role; return <Link className="entity-card" to={`/teams/${team.id}`} key={team.id}>
      <div className="entity-card-top"><span className="entity-icon"><Users size={17} /></span><ArrowUpRight size={15} className="muted-icon" /></div><h3>{team.name}</h3><p>{team.description || 'A shared space for planning and collaboration.'}</p><div className="entity-card-bottom"><span>{members.length} {members.length === 1 ? 'member' : 'members'}</span><span className="team-card-tags">{myRole && <Badge value={myRole}><ShieldCheck size={11} />{myRole.replace('TEAM_', '')}</Badge>}</span></div>
    </Link>; })}</div> : <div className="panel"><EmptyState icon={Users} title={teams.length ? 'No teams match' : 'Create your first team'} description={teams.length ? 'Try another search term.' : 'Invite your collaborators after you create a team.'} action={!teams.length && <Button onClick={() => setOpen(true)}><Plus size={15} /> Create team</Button>} /></div>}
    <Modal open={open} onClose={() => setOpen(false)} title="Create a team" description="Give your collaborators a shared home for projects."><TeamForm onSubmit={(values) => create.mutate(values)} onCancel={() => setOpen(false)} pending={create.isPending} /></Modal>
  </>;
}
