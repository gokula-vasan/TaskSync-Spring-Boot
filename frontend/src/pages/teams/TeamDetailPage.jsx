import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BriefcaseBusiness, LoaderCircle, Pencil, Plus, Search, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { teamApi } from '../../api/teamApi';
import { userApi } from '../../api/userApi';
import { queryKeys, ROLE_LABELS, TEAM_ROLES } from '../../constants';
import { useAuth } from '../../context/AuthContext';
import { Avatar, Badge, Button, ConfirmDialog, EmptyState, ErrorState, Field, Input, LoadingState, Modal, PageHeader, ProgressBar, Select, Textarea } from '../../components/ui';
import { canManage, formatDate, getApiError } from '../../utils/format';

const teamSchema = z.object({ name: z.string().trim().min(1, 'Team name is required').max(120), description: z.string().max(1000).optional() });

export default function TeamDetailPage() {
  const { teamId } = useParams();
  const id = Number(teamId);
  const { user } = useAuth();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [tab, setTab] = useState('members');
  const [query, setQuery] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const teamQuery = useQuery({ queryKey: queryKeys.team(id), queryFn: () => teamApi.get(id), enabled: Number.isFinite(id) });
  const membersQuery = useQuery({ queryKey: queryKeys.members(id), queryFn: () => teamApi.members(id), enabled: Number.isFinite(id) });
  const projectsQuery = useQuery({ queryKey: queryKeys.teamProjects(id), queryFn: () => teamApi.projects(id), enabled: Number.isFinite(id) });
  const members = membersQuery.data || [];
  const myRole = members.find((member) => member.userId === user?.id)?.role;
  const isOwner = myRole === 'TEAM_OWNER';
  const canManageProjects = canManage(myRole);
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm({ resolver: zodResolver(teamSchema), defaultValues: { name: '', description: '' } });
  const [nameSearch, setNameSearch] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  useEffect(() => { const timer = window.setTimeout(() => setSearchTerm(nameSearch.trim()), 250); return () => window.clearTimeout(timer); }, [nameSearch]);
  const userSearch = useQuery({ queryKey: ['users', 'search', searchTerm], queryFn: () => userApi.search(searchTerm), enabled: searchTerm.length > 1, staleTime: 30_000 });
  const availableUsers = (userSearch.data || []).filter((candidate) => !members.some((member) => member.userId === candidate.id));

  function refresh() { client.invalidateQueries({ queryKey: queryKeys.teams }); client.invalidateQueries({ queryKey: queryKeys.members(id) }); client.invalidateQueries({ queryKey: queryKeys.teamProjects(id) }); }
  const update = useMutation({ mutationFn: (payload) => teamApi.update(id, payload), onSuccess: (team) => { client.setQueryData(queryKeys.team(id), team); refresh(); setEditOpen(false); toast.success('Team updated'); }, onError: (error) => toast.error(getApiError(error)) });
  const add = useMutation({ mutationFn: (userId) => teamApi.addMember(id, userId), onSuccess: () => { refresh(); setNameSearch(''); setSearchTerm(''); toast.success('Member added'); }, onError: (error) => toast.error(getApiError(error)) });
  const roleUpdate = useMutation({ mutationFn: ({ userId, role }) => teamApi.updateRole(id, userId, role), onSuccess: () => { refresh(); toast.success('Role updated'); }, onError: (error) => toast.error(getApiError(error)) });
  const removeMember = useMutation({ mutationFn: (userId) => teamApi.removeMember(id, userId), onSuccess: () => { refresh(); setConfirm(null); toast.success('Member removed'); }, onError: (error) => toast.error(getApiError(error)) });
  const deleteTeam = useMutation({ mutationFn: () => teamApi.remove(id), onSuccess: () => { client.invalidateQueries({ queryKey: queryKeys.teams }); toast.success('Team deleted'); navigate('/teams'); }, onError: (error) => toast.error(getApiError(error)) });

  if (teamQuery.isLoading || membersQuery.isLoading) return <LoadingState />;
  if (teamQuery.isError || membersQuery.isError) return <ErrorState message="The team or membership details could not be loaded." onRetry={() => { teamQuery.refetch(); membersQuery.refetch(); }} />;
  const team = teamQuery.data;
  const projects = projectsQuery.data || [];
  const filteredMembers = members.filter((member) => `${member.name} ${member.email}`.toLowerCase().includes(query.toLowerCase()));

  return <>
    <Link to="/teams" className="back-link"><ArrowLeft size={13} /> All teams</Link>
    <PageHeader eyebrow="TEAM WORKSPACE" title={team.name} description={team.description || `${members.length} members · Created ${formatDate(team.createdAt)}`} actions={<>
      {isOwner && <Button variant="secondary" onClick={() => { reset({ name: team.name, description: team.description || '' }); setEditOpen(true); }}><Pencil size={14} /> Edit team</Button>}
      {isOwner && <Button variant="danger" onClick={() => setConfirm({ type: 'team' })}><Trash2 size={14} /> Delete</Button>}
    </>} />
    <div className="team-summary-grid"><div className="summary-mini"><Users size={17} /><span><small>Members</small><strong>{members.length}</strong></span></div><div className="summary-mini"><BriefcaseBusiness size={17} /><span><small>Projects</small><strong>{projects.length}</strong></span></div><div className="summary-mini"><ShieldCheck size={17} /><span><small>Your role</small><strong>{ROLE_LABELS[myRole] || 'Member'}</strong></span></div></div>
    <div className="tab-bar"><button className={`tab-button ${tab === 'members' ? 'tab-active' : ''}`} onClick={() => setTab('members')}><Users size={14} /> Members <span className="tab-count">{members.length}</span></button><button className={`tab-button ${tab === 'projects' ? 'tab-active' : ''}`} onClick={() => setTab('projects')}><BriefcaseBusiness size={14} /> Projects <span className="tab-count">{projects.length}</span></button><button className={`tab-button ${tab === 'overview' ? 'tab-active' : ''}`} onClick={() => setTab('overview')}><ShieldCheck size={14} /> Overview</button></div>
    {tab === 'members' && <section className="panel tab-panel"><div className="panel-heading"><div><h2>Team members</h2><p>Members and their access in this team.</p></div>{isOwner && <span className="owner-note"><ShieldCheck size={12} /> Owner controls</span>}</div>
      {isOwner && <div className="add-member-box"><div className="toolbar-search"><Search size={15} /><Input aria-label="Search users to add" placeholder="Search registered users by name or email…" value={nameSearch} onChange={(event) => setNameSearch(event.target.value)} /></div>{userSearch.isLoading && <LoadingState compact label="Searching users…" />}{availableUsers.length > 0 && <div className="member-search-results">{availableUsers.map((candidate) => <button className="member-search-option" key={candidate.id} onClick={() => add.mutate(candidate.id)} disabled={add.isPending}><Avatar name={candidate.name} size="sm" /><span><strong>{candidate.name}</strong><small>{candidate.email}</small></span><Plus size={15} /></button>)}</div>}{searchTerm.length > 1 && userSearch.isSuccess && !availableUsers.length && <div className="search-note">No new users matched this search.</div>}</div>}
      <div className="toolbar"><div className="toolbar-search"><Search size={15} /><Input aria-label="Filter team members" placeholder="Filter members…" value={query} onChange={(event) => setQuery(event.target.value)} /></div><span className="toolbar-count">{members.length} people</span></div>
      {filteredMembers.length ? <div className="member-table">{filteredMembers.map((member) => <div className="member-row" key={member.userId}><Avatar name={member.name} /><div className="member-info"><strong>{member.name}{member.userId === user?.id && ' (you)'}</strong><small>{member.email}</small></div><div className="member-actions">{isOwner && member.userId !== user?.id ? <Select aria-label={`Role for ${member.name}`} value={member.role} onChange={(event) => roleUpdate.mutate({ userId: member.userId, role: event.target.value })} disabled={roleUpdate.isPending}>{TEAM_ROLES.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}</Select> : <Badge value={member.role}>{ROLE_LABELS[member.role]}</Badge>}{isOwner && member.userId !== user?.id && <button className="icon-button danger-hover" aria-label={`Remove ${member.name}`} title="Remove member" onClick={() => setConfirm({ type: 'member', member })}><X size={15} /></button>}</div></div>)}</div> : <EmptyState icon={Users} title="No members match" description="Try another name or email." />}
    </section>}
    {tab === 'projects' && <section className="tab-panel">{projectsQuery.isLoading ? <LoadingState /> : projectsQuery.isError ? <ErrorState message="Projects for this team could not be loaded." onRetry={() => projectsQuery.refetch()} /> : projects.length ? <div className="entity-grid">{projects.map((project) => <Link className="entity-card" to={`/projects/${project.id}`} key={project.id}><div className="entity-card-top"><span className="entity-icon"><BriefcaseBusiness size={17} /></span><Badge value={project.status} /></div><h3>{project.name}</h3><p>{project.description || 'No project description.'}</p><div className="entity-card-bottom"><span>Progress</span><span>{project.completionPercentage}%</span></div><ProgressBar value={project.completionPercentage} /></Link>)}</div> : <section className="panel"><EmptyState icon={BriefcaseBusiness} title="No projects in this team" description={canManageProjects ? 'Create a project to organize your work.' : 'Projects created for this team will appear here.'} action={canManageProjects && <Link className="button button-primary" to="/projects" state={{ openCreate: true }}>Create project</Link>} /></section>}</section>}
    {tab === 'overview' && <section className="panel team-overview"><h2>About {team.name}</h2><p>{team.description || 'This team has not added a description yet.'}</p><div className="overview-meta"><span>Created {formatDate(team.createdAt)}</span><span>Team ID {team.id}</span><span>{ROLE_LABELS[myRole] || 'Member'} access</span></div></section>}

    <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit team" description="Update the name or description for this team."><form onSubmit={handleSubmit((values) => update.mutate(values))}><div className="form-stack"><Field label="Team name" required error={errors.name?.message}><Input {...register('name')} /></Field><Field label="Description" error={errors.description?.message}><Textarea maxLength={1000} {...register('description')} /></Field></div><div className="form-actions"><Button variant="secondary" onClick={() => setEditOpen(false)}>Cancel</Button><Button type="submit" disabled={isSubmitting || update.isPending}>Save changes</Button></div></form></Modal>
    <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title={confirm?.type === 'team' ? 'Delete this team?' : 'Remove this member?'} description={confirm?.type === 'team' ? 'This permanently removes the team and its associated records. This cannot be undone.' : `Remove ${confirm?.member?.name} from this team?`} onConfirm={() => confirm?.type === 'team' ? deleteTeam.mutate() : removeMember.mutate(confirm.member.userId)} confirming={deleteTeam.isPending || removeMember.isPending} />
  </>;
}
