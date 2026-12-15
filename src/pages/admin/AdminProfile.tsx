import { useEffect, useRef, useState } from 'react'
import { Camera, KeyRound, Loader2, Save, ShieldCheck, UserRound } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'

function makeSquareAvatar(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 512
      canvas.height = 512
      const context = canvas.getContext('2d')
      if (!context) {
        URL.revokeObjectURL(objectUrl)
        reject(new Error('Could not process this image in the browser.'))
        return
      }
      const cropSize = Math.min(image.naturalWidth, image.naturalHeight)
      const sourceX = (image.naturalWidth - cropSize) / 2
      const sourceY = (image.naturalHeight - cropSize) / 2
      context.drawImage(image, sourceX, sourceY, cropSize, cropSize, 0, 0, 512, 512)
      URL.revokeObjectURL(objectUrl)
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Could not create the resized image.')), 'image/webp', 0.86)
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('This image could not be opened.'))
    }
    image.src = objectUrl
  })
}

export default function AdminProfile() {
  const { user, profile } = useAuth()
  const { toast } = useToast()
  const imageInput = useRef<HTMLInputElement>(null)
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '')
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? '')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)

  useEffect(() => {
    setDisplayName(profile?.display_name ?? '')
    setAvatarUrl(profile?.avatar_url ?? '')
  }, [profile?.display_name, profile?.avatar_url])

  const initials = displayName.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  const saveProfile = async () => {
    if (!user) return
    const name = displayName.trim()
    if (!name) {
      toast({ title: 'Name is required', variant: 'destructive' })
      return
    }
    setSavingProfile(true)
    try {
      const { error } = await supabase.from('profiles').update({ display_name: name }).eq('user_id', user.id)
      if (error) throw error
      window.dispatchEvent(new CustomEvent('profileUpdated'))
      toast({ title: 'Admin profile updated' })
    } catch (error) {
      toast({ title: 'Could not save profile', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' })
    } finally {
      setSavingProfile(false)
    }
  }

  const uploadAvatar = async (file?: File) => {
    if (!user || !file) return
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Choose an image file', variant: 'destructive' })
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: 'Image is too large', description: 'Choose a file smaller than 10 MB.', variant: 'destructive' })
      return
    }
    setUploadingAvatar(true)
    try {
      const image = await makeSquareAvatar(file)
      const path = `${user.id}/admin-avatar.webp`
      const { error: uploadError } = await supabase.storage.from('avatars').upload(path, image, { contentType: 'image/webp', upsert: true })
      if (uploadError) throw uploadError
      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      const nextUrl = `${data.publicUrl}?v=${Date.now()}`
      const { error: profileError } = await supabase.from('profiles').update({ avatar_url: nextUrl }).eq('user_id', user.id)
      if (profileError) throw profileError
      setAvatarUrl(nextUrl)
      window.dispatchEvent(new CustomEvent('profileUpdated'))
      toast({ title: 'Profile photo updated', description: 'Image resized to 512 × 512.' })
    } catch (error) {
      toast({ title: 'Could not update photo', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' })
    } finally {
      setUploadingAvatar(false)
      if (imageInput.current) imageInput.current.value = ''
    }
  }

  const changePassword = async () => {
    if (newPassword.length < 8) {
      toast({ title: 'Password is too short', description: 'Use at least 8 characters.', variant: 'destructive' })
      return
    }
    if (newPassword !== confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'destructive' })
      return
    }
    setChangingPassword(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
      setNewPassword('')
      setConfirmPassword('')
      toast({ title: 'Password changed' })
    } catch (error) {
      toast({ title: 'Could not change password', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' })
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <div className="w-full space-y-6 py-2">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Admin Profile</h2>
        <p className="mt-1 text-sm text-muted-foreground">Update your administrator name, photo, and sign-in password.</p>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><UserRound className="h-5 w-5" />Profile details</CardTitle>
          <CardDescription>Your profile photo and name are used in the admin header.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar className="h-20 w-20 border"><AvatarImage src={avatarUrl || undefined} alt="Admin profile" /><AvatarFallback className="text-xl">{initials || 'AD'}</AvatarFallback></Avatar>
            <div className="space-y-2">
              <input ref={imageInput} type="file" accept="image/*" className="hidden" onChange={(event) => void uploadAvatar(event.target.files?.[0])} />
              <Button type="button" variant="outline" onClick={() => imageInput.current?.click()} disabled={uploadingAvatar}>
                {uploadingAvatar ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Camera className="mr-2 h-4 w-4" />}
                {uploadingAvatar ? 'Uploading photo…' : 'Change profile photo'}
              </Button>
              <p className="text-xs text-muted-foreground">Square crop, 512 × 512 WebP. Maximum file size 10 MB.</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="admin-display-name">Display name</Label><Input id="admin-display-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={80} autoComplete="name" /></div>
            <div className="space-y-2"><Label htmlFor="admin-email">Account email</Label><Input id="admin-email" value={user?.email ?? ''} readOnly disabled /><p className="text-xs text-muted-foreground">Email changes are managed through account security settings.</p></div>
          </div>
          <div className="flex items-center justify-between gap-4 border-t pt-4">
            <Badge variant="secondary"><ShieldCheck className="mr-1.5 h-3.5 w-3.5" />Administrator</Badge>
            <Button onClick={() => void saveProfile()} disabled={savingProfile || !displayName.trim()}>{savingProfile ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Save profile</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5" />Change password</CardTitle>
          <CardDescription>Choose a new password for this administrator account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="admin-new-password">New password</Label><Input id="admin-new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="admin-confirm-password">Confirm new password</Label><Input id="admin-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></div>
          </div>
          <div className="flex justify-end"><Button onClick={() => void changePassword()} disabled={changingPassword || !newPassword || !confirmPassword}>{changingPassword ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}Update password</Button></div>
        </CardContent>
      </Card>
      </div>
    </div>
  )
}
