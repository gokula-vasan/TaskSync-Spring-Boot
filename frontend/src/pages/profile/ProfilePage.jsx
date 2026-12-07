import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Mail, ShieldCheck, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi } from '../../api/userApi';
import { queryKeys } from '../../constants';
import { useAuth } from '../../context/AuthContext';
import { Avatar, Button, Field, Input, PageHeader } from '../../components/ui';
import { getApiError } from '../../utils/format';

const schema = z.object({ name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be 100 characters or fewer') });

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const client = useQueryClient();
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: user?.name || '' } });
  useEffect(() => reset({ name: user?.name || '' }), [user?.name, reset]);
  const update = useMutation({ mutationFn: userApi.updateMe, onSuccess: (updated) => { setUser(updated); client.setQueryData(queryKeys.me, updated); client.invalidateQueries({ queryKey: queryKeys.dashboard }); reset({ name: updated.name }); toast.success('Profile updated'); }, onError: (error) => toast.error(getApiError(error)) });
  return <>
    <PageHeader eyebrow="YOUR ACCOUNT" title="Profile" description="Keep your personal details up to date." />
    <section className="panel profile-panel"><div className="profile-card"><Avatar name={user?.name} size="lg" /><div><h2>{user?.name}</h2><p>{user?.email}</p></div><span className="profile-verified"><ShieldCheck size={14} /> Authenticated account</span></div>
      <form className="profile-form" onSubmit={handleSubmit((values) => update.mutate(values))}><Field label="Full name" required error={errors.name?.message}><div className="input-icon-wrap"><UserRound size={15} /><Input maxLength={100} {...register('name')} /></div></Field><Field label="Email address" hint="Email is read-only in the current backend profile API."><div className="input-icon-wrap input-disabled"><Mail size={15} /><Input value={user?.email || ''} disabled readOnly /></div></Field><div className="form-actions"><Button variant="secondary" disabled={!isDirty} onClick={() => reset({ name: user?.name || '' })}>Discard</Button><Button type="submit" disabled={!isDirty || update.isPending}>{update.isPending ? 'Saving…' : 'Save changes'}</Button></div></form>
    </section>
  </>;
}
