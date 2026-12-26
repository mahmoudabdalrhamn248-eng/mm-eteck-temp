import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader';
import ThemeToggle from '../components/ThemeToggle';
import { getCurrentUser, isAdmin, supabase } from '../lib/supabase';

function parseYouTubeVideos(input) {
  const lines = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const videos = [];
  for (const line of lines) {
    const parts = line.split('|').map((part) => part.trim());
    const rawUrl = parts.length >= 3 ? parts.at(-1) : parts.length === 2 ? parts[1] : line;
    const url = new URL(rawUrl);
    const list = url.searchParams.get('list');
    if (list) {
      throw new Error('أدخل روابط فيديو فردية فقط، وليس رابط قائمة تشغيل.');
    }
    let id = url.hostname.endsWith('youtu.be')
      ? url.pathname.split('/').filter(Boolean)[0]
      : url.searchParams.get('v') || url.pathname.match(/\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/)?.[1];
    if (/^[A-Za-z0-9_-]{11}$/.test(id || '')) {
      videos.push({
        title: parts.length >= 3 ? parts[0] : `الدرس ${videos.length + 1}`,
        description: parts.length >= 3 ? parts.slice(1, -1).join(' | ') : '',
        youtube_video_id: id,
        position: videos.length + 1
      });
    } else {
      throw new Error(`رابط YouTube غير صحيح: ${rawUrl}`);
    }
  }
  return videos;
}

export default function AdminPage() {
  const [allowed, setAllowed] = useState(null);
  const [data, setData] = useState({ courses: [], categories: [], admins: [], users: [] });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [addingLesson, setAddingLesson] = useState(null);

  async function loadData() {
    const [coursesResult, categoriesResult, adminsResult, usersResult] = await Promise.all([
      supabase.from('courses').select('*').order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('name'),
      supabase.rpc('list_admins'),
      supabase.rpc('list_admin_users')
    ]);
    const failed = [coursesResult, categoriesResult, adminsResult, usersResult].find((result) => result.error);
    if (failed) throw failed.error;
    setData({
      courses: coursesResult.data || [],
      categories: categoriesResult.data || [],
      admins: adminsResult.data || [],
      users: usersResult.data || []
    });
  }

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const user = await getCurrentUser();
        const admin = user && await isAdmin();
        if (!active) return;
        setAllowed(Boolean(admin));
        if (admin) await loadData();
      } catch (error) {
        console.error(error);
        setAllowed(false);
      }
    }
    initialize();
    return () => {
      active = false;
    };
  }, []);

  async function addAdmin(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const email = event.currentTarget.email.value.trim().toLowerCase();
      const { error } = await supabase.rpc('add_admin_by_email', { target_email: email });
      if (error) throw error;
      setMessage('تمت إضافة المسؤول بنجاح.');
      event.currentTarget.reset();
      await loadData();
    } catch (error) {
      setMessage(error.message || 'تعذر إضافة المسؤول.');
    } finally {
      setBusy(false);
    }
  }

  async function createCategory(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const pathSteps = String(form.get('path_steps') || '').split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
    setBusy(true);
    try {
      const { error } = await supabase.from('categories').insert({
        name: String(form.get('name')).trim(),
        icon: String(form.get('icon')).trim(),
        description: String(form.get('description')).trim(),
        path_title: String(form.get('path_title')).trim(),
        path_description: String(form.get('path_description')).trim(),
        path_steps: pathSteps
      });
      if (error) throw error;
      event.currentTarget.reset();
      setMessage('تمت إضافة القسم.');
      await loadData();
    } catch (error) {
      setMessage(error.message || 'تعذر إضافة القسم.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`حذف قسم "${category.name}"؟`)) return;
    setBusy(true);
    try {
      const { count } = await supabase.from('courses').select('id', { count: 'exact', head: true }).eq('category', category.name);
      if (count > 0) throw new Error('لا يمكن حذف قسم به دورات.');
      const { error } = await supabase.from('categories').delete().eq('id', category.id);
      if (error) throw error;
      setMessage('تم حذف القسم.');
      await loadData();
    } catch (error) {
      setMessage(error.message || 'تعذر حذف القسم.');
    } finally {
      setBusy(false);
    }
  }

  async function createCourse(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const youtubeVideos = parseYouTubeVideos(String(form.get('videos') || ''));
      const price = Number(form.get('price'));
      const courseData = {
        title: String(form.get('title')).trim(),
        category: String(form.get('category')).trim(),
        description: String(form.get('description')).trim(),
        price,
        is_free: price === 0,
        is_published: form.get('publish') === 'on',
        thumbnail_url: String(form.get('thumbnail_url')).trim() || null,
        rating: 0,
        lessons_count: youtubeVideos.length,
        level: String(form.get('level')).trim() || 'كل المستويات'
      };
      const { data: course, error } = await supabase.from('courses').insert(courseData).select('id').single();
      if (error) throw error;
      if (youtubeVideos.length) {
        const { error: lessonsError } = await supabase
          .from('course_lessons')
          .insert(youtubeVideos.map((lesson) => ({ ...lesson, course_id: course.id })));
        if (lessonsError) throw lessonsError;
      }
      event.currentTarget.reset();
      setMessage('تمت إضافة الدورة.');
      await loadData();
    } catch (error) {
      setMessage(error.message || 'تعذر إضافة الدورة.');
    } finally {
      setBusy(false);
    }
  }

  async function updateCourse(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const price = Number(form.get('price'));
      const { error } = await supabase.from('courses').update({
        title: String(form.get('title')).trim(),
        category: String(form.get('category')).trim(),
        description: String(form.get('description')).trim(),
        price,
        is_free: price === 0,
        level: String(form.get('level')).trim(),
        is_published: form.get('is_published') === 'on'
      }).eq('id', editingCourse.id);
      if (error) throw error;
      setEditingCourse(null);
      setMessage('تم تحديث الدورة.');
      await loadData();
    } catch (error) {
      setMessage(error.message || 'تعذر تحديث الدورة.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteCourse(course) {
    if (!window.confirm(`حذف دورة "${course.title}"؟`)) return;
    setBusy(true);
    try {
      const { error } = await supabase.from('courses').delete().eq('id', course.id);
      if (error) throw error;
      setMessage('تم حذف الدورة.');
      await loadData();
    } catch (error) {
      setMessage(error.message || 'تعذر حذف الدورة.');
    } finally {
      setBusy(false);
    }
  }

  async function addLesson(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const url = String(form.get('url')).trim();
      const id = videoId(url);
      if (!id) throw new Error('رابط فيديو YouTube غير صحيح.');
      const { count } = await supabase
        .from('course_lessons')
        .select('id', { count: 'exact', head: true })
        .eq('course_id', addingLesson.id);
      const { error } = await supabase.from('course_lessons').insert({
        course_id: addingLesson.id,
        title: String(form.get('title')).trim(),
        description: String(form.get('description')).trim(),
        youtube_video_id: id,
        position: (count || 0) + 1
      });
      if (error) throw error;
      const { error: countError } = await supabase
        .from('courses')
        .update({ lessons_count: (count || 0) + 1 })
        .eq('id', addingLesson.id);
      if (countError) throw countError;
      setAddingLesson(null);
      setMessage('تمت إضافة الدرس.');
      await loadData();
    } catch (error) {
      setMessage(error.message || 'تعذر إضافة الدرس.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleBan(user) {
    setBusy(true);
    try {
      const action = user.is_banned ? 'unban' : 'ban';
      const { error } = await supabase.functions.invoke('admin-user-ban', {
        body: { userId: user.id, action }
      });
      if (error) throw error;
      setMessage(action === 'ban' ? 'تم حظر الطالب.' : 'تم رفع الحظر.');
      await loadData();
    } catch (error) {
      setMessage(error.message || 'تعذر تحديث الحظر.');
    } finally {
      setBusy(false);
    }
  }

  function videoId(value) {
    const text = String(value || '').trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;
    try {
      const url = new URL(text);
      return url.hostname.endsWith('youtu.be')
        ? url.pathname.split('/').filter(Boolean)[0]
        : url.searchParams.get('v') || url.pathname.match(/\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/)?.[1];
    } catch {
      return '';
    }
  }

  if (allowed === null) {
    return <><SiteHeader admin /><ThemeToggle /><main className="container admin-page"><p>جاري التحقق...</p></main></>;
  }
  if (!allowed) {
    return (
      <>
        <SiteHeader admin /><ThemeToggle />
        <main className="container admin-page">
          <section className="admin-denied"><h2>الصفحة دي للمسؤولين فقط</h2><Link className="btn-primary" to="/login">تسجيل الدخول</Link></section>
        </main>
      </>
    );
  }

  return (
    <>
      <SiteHeader admin /><ThemeToggle />
      <main className="container admin-page">
        <header className="admin-heading"><h1>لوحة الإدارة</h1><p>إدارة المنصة والمسؤولين بصلاحيات آمنة.</p></header>
        <p className="msg">{message}</p>
        <div className="admin-stats">
          <article className="admin-stat"><span>إجمالي الدورات</span><strong>{data.courses.length}</strong></article>
          <article className="admin-stat"><span>الدورات المنشورة</span><strong>{data.courses.filter((course) => course.is_published).length}</strong></article>
          <article className="admin-stat"><span>المسؤولون</span><strong>{data.admins.length}</strong></article>
        </div>
        <div className="admin-grid">
          <section className="admin-panel">
            <h2>إضافة قسم</h2>
            <form onSubmit={createCategory}>
              <div className="field"><label>اسم القسم<input name="name" required /></label></div>
              <div className="field"><label>الأيقونة<input name="icon" defaultValue="📚" required /></label></div>
              <div className="field"><label>نبذة القسم<textarea name="description" required /></label></div>
              <div className="field"><label>اسم المسار<input name="path_title" required /></label></div>
              <div className="field"><label>وصف المسار<textarea name="path_description" required /></label></div>
              <div className="field"><label>مراحل المسار<textarea name="path_steps" required /></label></div>
              <button className="auth-btn" type="submit" disabled={busy}>إضافة القسم</button>
            </form>
          </section>

          <section className="admin-panel">
            <h2>الأقسام الحالية</h2>
            <ul className="admin-list">
              {data.categories.map((category) => (
                <li key={category.id}>
                  <strong>{category.icon} {category.name}</strong>
                  <span>{category.description}</span>
                  <button className="btn-danger admin-action" type="button" onClick={() => deleteCategory(category)}>حذف القسم</button>
                </li>
              ))}
            </ul>
          </section>

          <section className="admin-panel">
            <h2>إضافة مسؤول</h2>
            <form onSubmit={addAdmin}>
              <div className="field"><label>البريد الإلكتروني<input name="email" type="email" required /></label></div>
              <button className="auth-btn" type="submit" disabled={busy}>إضافة المسؤول</button>
            </form>
          </section>

          <section className="admin-panel">
            <h2>المسؤولون الحاليون</h2>
            <ul className="admin-list">
              {data.admins.map((admin) => <li key={admin.id}><strong>{admin.full_name || 'مسؤول'}</strong><span>{admin.email}</span></li>)}
            </ul>
          </section>

          <section className="admin-panel admin-course-form-panel">
            <h2>إضافة دورة وفيديوهات</h2>
            <form onSubmit={createCourse}>
              <div className="field"><label>اسم الدورة<input name="title" required /></label></div>
              <div className="field"><label>المجال<input name="category" list="categoryOptions" required /></label></div>
              <datalist id="categoryOptions">{data.categories.map((category) => <option key={category.id} value={category.name} />)}</datalist>
              <div className="field"><label>وصف الدورة<textarea name="description" /></label></div>
              <div className="field"><label>السعر<input name="price" type="number" min="0" step="0.01" defaultValue="0" required /></label></div>
              <div className="field"><label>المستوى<input name="level" defaultValue="كل المستويات" /></label></div>
              <div className="field"><label>رابط صورة الغلاف<input name="thumbnail_url" type="url" /></label></div>
              <div className="field"><label>روابط YouTube الفردية<textarea name="videos" required placeholder="عنوان الدرس | وصف الدرس | رابط الفيديو" /></label></div>
              <label className="admin-checkbox"><input name="publish" type="checkbox" /> نشر الدورة فوراً</label>
              <button className="auth-btn" type="submit" disabled={busy}>إضافة الدورة</button>
            </form>
          </section>

          <section className="admin-panel admin-course-form-panel">
            <h2>إدارة الدورات</h2>
            <ul className="admin-list">
              {data.courses.map((course) => (
                <li key={course.id}>
                  <strong>{course.title}</strong>
                  <span>{course.category} · {course.is_published ? 'منشورة' : 'مسودة'} · {course.is_free ? 'مجانية' : `${course.price} جنيه`}</span>
                  <div className="admin-course-actions">
                    <button className="btn-outline admin-action" type="button" onClick={() => setEditingCourse(course)}>تعديل</button>
                    <button className="btn-outline admin-action" type="button" onClick={() => setAddingLesson(course)}>إضافة درس</button>
                    <button className="btn-danger admin-action" type="button" onClick={() => deleteCourse(course)}>حذف</button>
                  </div>
                  {editingCourse?.id === course.id && (
                    <form className="admin-course-edit-form" onSubmit={updateCourse}>
                      <div className="field"><label>اسم الدورة<input name="title" defaultValue={course.title} required /></label></div>
                      <div className="field"><label>المجال<input name="category" defaultValue={course.category} required /></label></div>
                      <div className="field"><label>الوصف<textarea name="description" defaultValue={course.description} /></label></div>
                      <div className="field"><label>السعر<input name="price" type="number" min="0" step="0.01" defaultValue={course.price} required /></label></div>
                      <div className="field"><label>المستوى<input name="level" defaultValue={course.level} /></label></div>
                      <label className="admin-checkbox"><input name="is_published" type="checkbox" defaultChecked={course.is_published} /> منشورة</label>
                      <button className="btn-primary admin-action" type="submit" disabled={busy}>حفظ</button>
                    </form>
                  )}
                  {addingLesson?.id === course.id && (
                    <form className="admin-course-add-lesson-form" onSubmit={addLesson}>
                      <div className="field"><label>اسم الدرس<input name="title" required /></label></div>
                      <div className="field"><label>وصف الدرس<textarea name="description" required /></label></div>
                      <div className="field"><label>رابط YouTube<input name="url" type="url" required /></label></div>
                      <button className="btn-primary admin-action" type="submit" disabled={busy}>حفظ الدرس</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="admin-panel admin-course-form-panel">
            <h2>إدارة حسابات الطلاب</h2>
            <ul className="admin-list">
              {data.users.map((user) => (
                <li key={user.id}>
                  <strong>{user.full_name || 'طالب'}</strong><span>{user.email}</span>
                  <button className="btn-outline admin-action" type="button" disabled={busy} onClick={() => toggleBan(user)}>
                    {user.is_banned ? 'رفع الحظر' : 'حظر الطالب'}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </>
  );
}
