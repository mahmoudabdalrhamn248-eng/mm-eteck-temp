const adminState = document.getElementById('adminState');
const adminDashboard = document.getElementById('adminDashboard');
const adminDenied = document.getElementById('adminDenied');
const adminMessage = document.getElementById('adminMessage');
const courseMessage = document.getElementById('courseMessage');
const userMessage = document.getElementById('userMessage');
const adminEmail = document.getElementById('adminEmail');
const addAdminForm = document.getElementById('addAdminForm');
const addAdminBtn = document.getElementById('addAdminBtn');
const createCourseForm = document.getElementById('createCourseForm');
const createCourseBtn = document.getElementById('createCourseBtn');
const createCourseMessage = document.getElementById('createCourseMessage');
const logoutBtn = document.getElementById('logoutBtn');

function showMessage(element, text, type = '') {
  element.textContent = text;
  element.className = `msg ${type}`.trim();
}

async function getBanErrorMessage(error) {
  const response = error?.context;
  if (!response || typeof response.clone !== 'function') {
    return 'تعذر تحديث الحظر. حاول مرة أخرى.';
  }

  try {
    const { error: code, databaseErrorCode } = await response.clone().json();
    if (code === 'target_check_failed' && databaseErrorCode) {
      return `تعذر التحقق من حساب الطالب في قاعدة البيانات (رمز ${databaseErrorCode}).`;
    }

    const messages = {
      authentication_required: 'انتهت جلسة الدخول. سجّل الدخول مرة أخرى.',
      admin_required: 'الحساب الحالي غير مصرح له بإدارة الطلاب.',
      cannot_ban_self: 'لا يمكن حظر حسابك الحالي.',
      cannot_ban_admin: 'لا يمكن حظر حساب مسؤول.',
      server_configuration_error: 'إعدادات خدمة الحظر غير مكتملة في Supabase.',
      admin_check_failed: 'تعذر التحقق من صلاحيات المسؤول في قاعدة البيانات.',
      target_check_failed: 'تعذر التحقق من حساب الطالب في قاعدة البيانات.',
      user_not_found: 'حساب الطالب غير موجود.',
      ban_failed: 'رفض Supabase تغيير حالة الحظر.',
      invalid_user_id: 'معرّف حساب الطالب غير صالح.',
      invalid_action: 'طلب الحظر غير صالح.',
      invalid_request_body: 'بيانات طلب الحظر غير صالحة.',
      origin_not_allowed: 'عنوان الموقع غير مسموح له باستخدام خدمة الحظر.',
      method_not_allowed: 'طريقة طلب الحظر غير مدعومة.'
    };

    if (code && Object.prototype.hasOwnProperty.call(messages, code)) return messages[code];
    if (code) return `تعذر تحديث الحظر. رمز الخطأ: ${code} (HTTP ${response.status}).`;
  } catch (parseError) {
    console.error('MMETECK: تعذر قراءة تفاصيل خطأ خدمة الحظر', parseError);
  }

  return `تعذر تحديث الحظر (HTTP ${response.status}). راجع سجل وظيفة admin-user-ban في Supabase.`;
}

function showAdminMessage(text, type = '') {
  showMessage(adminMessage, text, type);
}

function getAdminErrorMessage(error) {
  if (error.code === 'P0002') {
    return 'مفيش حساب مسجل بالبريد ده. لازم المستخدم ينشئ حساب الأول.';
  }
  if (error.code === '22023') {
    return 'اكتب بريد إلكتروني صحيح.';
  }
  if (error.code === '42501') {
    return 'الحساب الحالي غير مصرح له بإدارة المسؤولين.';
  }
  if (error.code === 'PGRST202' || error.code === '42883') {
    return 'إعداد إدارة المسؤولين غير مكتمل. شغّل ملف DATABASE/admin-tools.SQL في Supabase.';
  }
  return 'حصلت مشكلة أثناء تنفيذ الطلب. حاول مرة أخرى.';
}

function renderAdmins(admins) {
  const adminsList = document.getElementById('adminsList');
  adminsList.replaceChildren();

  if (!admins.length) {
    const emptyItem = document.createElement('li');
    emptyItem.textContent = 'لا يوجد مسؤولون لعرضهم.';
    adminsList.append(emptyItem);
    return;
  }

  admins.forEach((admin) => {
    const item = document.createElement('li');
    const name = document.createElement('strong');
    name.textContent = admin.full_name || 'مسؤول';
    const email = document.createElement('span');
    email.textContent = admin.email;
    item.append(name, email);
    adminsList.append(item);
  });
}

function renderCourses(courses) {
  const coursesList = document.getElementById('adminCourses');
  coursesList.replaceChildren();

  if (!courses.length) {
    const emptyItem = document.createElement('li');
    emptyItem.textContent = 'لا توجد دورات.';
    coursesList.append(emptyItem);
    return;
  }

  courses.forEach((course) => {
    const item = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = course.title;
    const category = document.createElement('span');
    category.textContent = course.category || 'دورة عامة';
    const status = document.createElement('span');
    status.textContent = course.is_published ? ' · منشورة' : ' · مسودة';
    const priceInfo = document.createElement('span');
    priceInfo.textContent = course.is_free ? ' · مجانية' : ` · السعر: ${course.price} جنيه`;
    const publishButton = document.createElement('button');
    publishButton.type = 'button';
    publishButton.className = course.is_published ? 'btn-outline admin-action' : 'btn-primary admin-action';
    publishButton.textContent = course.is_published ? 'إلغاء النشر' : 'نشر الدورة';
    publishButton.addEventListener('click', async () => {
      publishButton.disabled = true;
      showMessage(courseMessage, '');

      try {
        const { error } = await window.supabaseClient
          .from('courses')
          .update({ is_published: !course.is_published })
          .eq('id', course.id);
        if (error) throw error;

        showMessage(
          courseMessage,
          course.is_published ? 'تم إلغاء نشر الدورة.' : 'تم نشر الدورة بنجاح.',
          'success'
        );
        await loadAdminDashboardData();
      } catch (error) {
        console.error('MMETECK: تعذر تحديث حالة نشر الدورة', error);
        showMessage(courseMessage, 'تعذر تحديث الدورة. حاول مرة أخرى.', 'error');
        publishButton.disabled = false;
      }
    });

    const editPriceButton = document.createElement('button');
    editPriceButton.type = 'button';
    editPriceButton.className = 'btn-outline admin-action';
    editPriceButton.textContent = 'تعديل السعر';

    const priceForm = document.createElement('form');
    priceForm.className = 'admin-course-price-form hidden';

    const priceField = document.createElement('div');
    priceField.className = 'field';
    const priceLabel = document.createElement('label');
    priceLabel.htmlFor = `coursePrice-${course.id}`;
    priceLabel.textContent = 'السعر بالجنيه';
    const priceInput = document.createElement('input');
    priceInput.id = `coursePrice-${course.id}`;
    priceInput.type = 'number';
    priceInput.name = 'price';
    priceInput.min = '0.01';
    priceInput.step = '0.01';
    priceInput.required = true;
    priceInput.defaultValue = course.is_free ? '0' : String(course.price);
    priceInput.value = priceInput.defaultValue;
    priceInput.disabled = course.is_free;
    priceField.append(priceLabel, priceInput);

    const freeLabel = document.createElement('label');
    freeLabel.className = 'admin-checkbox';
    const freeCheckbox = document.createElement('input');
    freeCheckbox.type = 'checkbox';
    freeCheckbox.defaultChecked = course.is_free;
    freeCheckbox.checked = course.is_free;
    const freeText = document.createElement('span');
    freeText.textContent = 'الكورس مجاني';
    freeLabel.append(freeCheckbox, freeText);
    freeCheckbox.addEventListener('change', () => {
      priceInput.disabled = freeCheckbox.checked;
      if (freeCheckbox.checked) {
        priceInput.value = '0';
      } else if (Number(priceInput.value) === 0) {
        priceInput.value = '';
      }
    });

    const savePriceButton = document.createElement('button');
    savePriceButton.type = 'submit';
    savePriceButton.className = 'btn-primary admin-action';
    savePriceButton.textContent = 'حفظ السعر';
    const cancelPriceButton = document.createElement('button');
    cancelPriceButton.type = 'button';
    cancelPriceButton.className = 'btn-outline admin-action';
    cancelPriceButton.textContent = 'إلغاء';

    const priceFormActions = document.createElement('div');
    priceFormActions.className = 'admin-course-actions';
    priceFormActions.append(savePriceButton, cancelPriceButton);
    priceForm.append(priceField, freeLabel, priceFormActions);

    editPriceButton.addEventListener('click', () => {
      priceForm.classList.remove('hidden');
      priceInput.focus();
    });
    cancelPriceButton.addEventListener('click', () => {
      priceForm.reset();
      priceInput.disabled = freeCheckbox.checked;
      priceForm.classList.add('hidden');
    });
    priceForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const isFree = freeCheckbox.checked;
      const price = isFree ? 0 : Number(priceInput.value);
      if (!isFree && (!Number.isFinite(price) || price <= 0)) {
        priceInput.reportValidity();
        return;
      }

      savePriceButton.disabled = true;
      cancelPriceButton.disabled = true;
      savePriceButton.textContent = 'جاري الحفظ...';
      showMessage(courseMessage, '');

      try {
        const { data, error } = await window.supabaseClient
          .from('courses')
          .update({ price, is_free: isFree })
          .eq('id', course.id)
          .select('id')
          .maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('لم يتم تحديث سعر الدورة.');
      } catch (error) {
        console.error('MMETECK: تعذر تحديث سعر الدورة', error);
        showMessage(courseMessage, 'تعذر تحديث سعر الدورة. حاول مرة أخرى.', 'error');
        savePriceButton.disabled = false;
        cancelPriceButton.disabled = false;
        savePriceButton.textContent = 'حفظ السعر';
        return;
      }

      showMessage(
        courseMessage,
        isFree ? `تم جعل دورة "${course.title}" مجانية.` : `تم تحديث سعر دورة "${course.title}".`,
        'success'
      );
      await loadAdminDashboardData().catch((refreshError) => {
        console.error('MMETECK: تعذر تحديث قائمة الدورات بعد تعديل السعر', refreshError);
        showMessage(courseMessage, 'تم تحديث السعر، لكن تعذر تحديث القائمة. حدّث الصفحة.', 'error');
      });
    });

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'btn-danger admin-action';
    deleteButton.textContent = 'حذف';
    deleteButton.addEventListener('click', async () => {
      if (!window.confirm(`هل أنت متأكد من حذف دورة "${course.title}"؟ سيتم حذف جميع دروسها نهائيًا.`)) {
        return;
      }

      deleteButton.disabled = true;
      deleteButton.textContent = 'جاري الحذف...';
      showMessage(courseMessage, '');

      try {
        const { data, error } = await window.supabaseClient
          .from('courses')
          .delete()
          .eq('id', course.id)
          .select('id')
          .maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('لم يتم حذف الدورة.');
      } catch (error) {
        console.error('MMETECK: تعذر حذف الدورة', error);
        showMessage(courseMessage, 'تعذر حذف الدورة. حاول مرة أخرى.', 'error');
        deleteButton.disabled = false;
        deleteButton.textContent = 'حذف';
        return;
      }

      showMessage(courseMessage, `تم حذف دورة "${course.title}" وجميع دروسها.`, 'success');
      await loadAdminDashboardData().catch((refreshError) => {
        console.error('MMETECK: تعذر تحديث قائمة الدورات بعد الحذف', refreshError);
        showMessage(courseMessage, 'تم حذف الدورة، لكن تعذر تحديث القائمة. حدّث الصفحة.', 'error');
      });
    });

    const courseActions = document.createElement('div');
    courseActions.className = 'admin-course-actions';
    courseActions.append(publishButton, deleteButton);

    item.append(title, category, status, priceInfo, editPriceButton, priceForm, courseActions);
    coursesList.append(item);
  });
}

function parseYouTubeVideos(input) {
  const entries = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!entries.length) throw new Error('أضف رابط فيديو أو قائمة تشغيل من YouTube.');
  if (entries.length > 101) throw new Error('الحد الأقصى 100 فيديو بالإضافة إلى قائمة تشغيل واحدة.');

  let playlistId = null;
  const videos = [];
  entries.forEach((entry) => {
    const separatorIndex = entry.indexOf('|');
    const title = separatorIndex >= 0 ? entry.slice(0, separatorIndex).trim() : '';
    const rawUrl = separatorIndex >= 0 ? entry.slice(separatorIndex + 1).trim() : entry;
    let url;
    try {
      url = new URL(rawUrl);
    } catch {
      throw new Error(`رابط YouTube غير صحيح: ${rawUrl}`);
    }

    const allowedHosts = new Set([
      'youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com',
      'youtu.be', 'www.youtu.be'
    ]);
    if (url.protocol !== 'https:' || !allowedHosts.has(url.hostname.toLowerCase())) {
      throw new Error('استخدم روابط YouTube آمنة تبدأ بـ https://.');
    }

    const listId = url.searchParams.get('list');
    if (listId) {
      if (!/^[A-Za-z0-9_-]{2,100}$/.test(listId)) {
        throw new Error('رابط قائمة التشغيل غير صحيح.');
      }
      if (playlistId && playlistId !== listId) {
        throw new Error('أضف قائمة تشغيل واحدة فقط لكل دورة.');
      }
      playlistId = listId;
      return;
    }

    let videoId = '';
    if (url.hostname.toLowerCase().endsWith('youtu.be')) {
      videoId = url.pathname.split('/').filter(Boolean)[0] || '';
    } else {
      videoId = url.searchParams.get('v') || '';
      if (!videoId) {
        const parts = url.pathname.split('/').filter(Boolean);
        if (['embed', 'shorts', 'live'].includes(parts[0])) videoId = parts[1] || '';
      }
    }
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      throw new Error(`تعذر استخراج معرّف فيديو YouTube من الرابط: ${rawUrl}`);
    }
    videos.push({
      title: (title || `الدرس ${videos.length + 1}`).slice(0, 200),
      youtube_video_id: videoId,
      position: videos.length + 1
    });
    if (videos.length > 100) throw new Error('الحد الأقصى 100 فيديو منفرد لكل دورة.');
  });

  if (!videos.length && !playlistId) {
    throw new Error('أضف رابط فيديو أو قائمة تشغيل من YouTube.');
  }
  return { playlistId, videos };
}

function getCourseThumbnailUrl(value) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error('رابط صورة الغلاف غير صحيح.');
  }
  if (url.protocol !== 'https:') throw new Error('رابط صورة الغلاف لازم يبدأ بـ https://.');
  return url.href;
}

async function createCourse(event) {
  event.preventDefault();
  if (!window.supabaseClient) {
    showMessage(createCourseMessage, 'تعذر الاتصال بالخدمة. حدّث الصفحة وحاول مرة أخرى.', 'error');
    return;
  }

  const formData = new FormData(createCourseForm);
  const price = Number(formData.get('price'));
  const enteredLessonCount = String(formData.get('lesson_count') || '').trim();
  const courseTitle = String(formData.get('title') || '').trim();
  const category = String(formData.get('category') || '').trim();
  if (!courseTitle || !category || !Number.isFinite(price) || price < 0) {
    showMessage(createCourseMessage, 'راجع اسم الدورة والمجال والسعر.', 'error');
    return;
  }

  let youtubeContent;
  let thumbnailUrl;
  let lessonsCount;
  try {
    youtubeContent = parseYouTubeVideos(String(formData.get('videos') || ''));
    thumbnailUrl = getCourseThumbnailUrl(String(formData.get('thumbnail_url') || ''));
    lessonsCount = enteredLessonCount
      ? Number(enteredLessonCount)
      : youtubeContent.videos.length;
    if (!Number.isSafeInteger(lessonsCount) || lessonsCount < 0) {
      throw new Error('عدد الدروس لازم يكون رقماً صحيحاً موجباً أو صفراً.');
    }
  } catch (error) {
    showMessage(createCourseMessage, error.message || 'راجع روابط الفيديوهات والبيانات.', 'error');
    return;
  }

  createCourseBtn.disabled = true;
  createCourseBtn.textContent = 'جاري حفظ الدورة...';
  showMessage(createCourseMessage, '');
  let createdCourseId = null;
  try {
    const { data: course, error: courseError } = await window.supabaseClient
      .from('courses')
      .insert({
        title: courseTitle,
        category,
        description: String(formData.get('description') || '').trim(),
        price,
        is_free: price === 0,
        is_published: formData.get('publish') === 'on',
        thumbnail_url: thumbnailUrl,
        rating: 0,
        lessons_count: lessonsCount,
        level: String(formData.get('level') || '').trim() || 'كل المستويات',
        youtube_playlist_id: youtubeContent.playlistId
      })
      .select('id')
      .single();
    if (courseError) throw courseError;
    createdCourseId = course.id;

    if (youtubeContent.videos.length) {
      const { error: lessonsError } = await window.supabaseClient
        .from('course_lessons')
        .insert(youtubeContent.videos.map((lesson) => ({
          ...lesson,
          course_id: createdCourseId
        })));
      if (lessonsError) {
        const { error: cleanupError } = await window.supabaseClient
          .from('courses')
          .delete()
          .eq('id', createdCourseId);
        if (cleanupError) {
          throw new Error('تعذر حفظ الدروس أو حذف الدورة غير المكتملة. راجع قائمة الدورات قبل إعادة المحاولة.');
        }
        createdCourseId = null;
        throw lessonsError;
      }
    }

    const published = formData.get('publish') === 'on';
    showMessage(
      createCourseMessage,
      published ? 'تمت إضافة الدورة ونشرها.' : 'تمت إضافة الدورة كمسودة. انشرها من قائمة الدورات وقت ما تحب.',
      'success'
    );
    createCourseForm.reset();
    document.getElementById('newCoursePrice').value = '0';
    document.getElementById('newCourseLevel').value = 'كل المستويات';
    await loadAdminDashboardData();
  } catch (error) {
    console.error('MMETECK: تعذر إنشاء الدورة', error);
    const message = createdCourseId
      ? 'تم إنشاء الدورة، لكن تعذر تحديث قائمة الإدارة. حدّث الصفحة للتحقق منها.'
      : 'تعذر إنشاء الدورة. تأكد من تشغيل ترحيل DATABASE/course-content.SQL ثم حاول مرة أخرى.';
    showMessage(createCourseMessage, message, 'error');
  } finally {
    createCourseBtn.disabled = false;
    createCourseBtn.textContent = 'إضافة الدورة';
  }
}

function renderUsers(users) {
  const usersList = document.getElementById('adminUsers');
  usersList.replaceChildren();

  if (!users.length) {
    const emptyItem = document.createElement('li');
    emptyItem.textContent = 'لا توجد حسابات طلاب لعرضها.';
    usersList.append(emptyItem);
    return;
  }

  users.forEach((user) => {
    const item = document.createElement('li');
    const name = document.createElement('strong');
    name.textContent = user.full_name || 'طالب';
    const email = document.createElement('span');
    email.textContent = user.email;
    const banButton = document.createElement('button');
    banButton.type = 'button';
    banButton.className = user.is_banned ? 'btn-primary admin-action' : 'btn-outline admin-action';
    banButton.textContent = user.is_banned ? 'رفع الحظر' : 'حظر الطالب';
    banButton.addEventListener('click', async () => {
      const action = user.is_banned ? 'unban' : 'ban';
      const confirmMessage = action === 'ban'
        ? `تأكيد حظر حساب ${user.email} حتى ترفع الحظر يدويًا؟`
        : `تأكيد رفع الحظر عن حساب ${user.email}؟`;
      if (!window.confirm(confirmMessage)) return;

      banButton.disabled = true;
      showMessage(userMessage, '');
      try {
        const { data, error } = await window.supabaseClient.functions.invoke('admin-user-ban', {
          body: { userId: user.id, action }
        });
        if (error) throw error;
        if (!data?.success) throw new Error('تعذر تأكيد الحظر.');

        showMessage(
          userMessage,
          action === 'ban'
            ? `تم حظر ${user.email}. يظل الحظر حتى ترفعه يدويًا.`
            : `تم رفع الحظر عن ${user.email}.`,
          'success'
        );
        user.is_banned = action === 'ban';
        banButton.textContent = user.is_banned ? 'رفع الحظر' : 'حظر الطالب';
        banButton.className = user.is_banned ? 'btn-primary admin-action' : 'btn-outline admin-action';
        await loadAdminDashboardData().catch((refreshError) => {
          console.error('MMETECK: تعذر تحديث قائمة الطلاب بعد تغيير الحظر', refreshError);
          showMessage(userMessage, 'تم تغيير الحظر، لكن تعذر تحديث القائمة. حدّث الصفحة.', 'error');
        });
      } catch (error) {
        console.error('MMETECK: تعذر تحديث حظر حساب الطالب', error);
        showMessage(userMessage, await getBanErrorMessage(error), 'error');
        banButton.disabled = false;
      }
    });

    item.append(name, email, banButton);
    usersList.append(item);
  });
}

async function loadAdminDashboardData() {
  const [courseCountResult, publishedResult, coursesResult, adminsResult, usersResult] = await Promise.all([
    window.supabaseClient.from('courses').select('id', { count: 'exact', head: true }),
    window.supabaseClient.from('courses').select('id', { count: 'exact', head: true })
      .eq('is_published', true),
    window.supabaseClient.from('courses')
      .select('id,title,category,is_published,price,is_free')
      .order('created_at', { ascending: false }),
    window.supabaseClient.rpc('list_admins'),
    window.supabaseClient.rpc('list_admin_users')
  ]);

  const failedResult = [courseCountResult, publishedResult, coursesResult, adminsResult, usersResult]
    .find((result) => result.error);
  if (failedResult) throw failedResult.error;

  const admins = adminsResult.data || [];
  const users = usersResult.data || [];
  document.getElementById('courseCount').textContent = String(courseCountResult.count ?? 0);
  document.getElementById('publishedCourseCount').textContent = String(publishedResult.count ?? 0);
  document.getElementById('adminCount').textContent = String(admins.length);
  renderAdmins(admins);
  renderCourses(coursesResult.data || []);
  renderUsers(users);
}

async function initializeAdminDashboard() {
  if (!window.supabaseClient) {
    adminState.textContent = 'تعذر الاتصال بالخدمة. حدّث الصفحة وحاول مرة أخرى.';
    return;
  }

  try {
    const user = await window.getCurrentUser();
    if (!user || !(await window.isAdmin())) {
      adminState.hidden = true;
      adminDenied.classList.remove('hidden');
      return;
    }

    adminDashboard.classList.remove('hidden');
    adminState.hidden = true;
    await loadAdminDashboardData();
  } catch (error) {
    console.error('MMETECK: تعذر تحميل لوحة الإدارة', error);
    adminState.hidden = false;
    adminState.textContent = getAdminErrorMessage(error);
  }
}

addAdminForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!window.supabaseClient) {
    showAdminMessage('تعذر الاتصال بالخدمة. حدّث الصفحة وحاول مرة أخرى.', 'error');
    return;
  }

  addAdminBtn.disabled = true;
  addAdminBtn.textContent = 'جاري إضافة المسؤول...';
  showAdminMessage('');

  try {
    const { data, error } = await window.supabaseClient.rpc('add_admin_by_email', {
      target_email: adminEmail.value.trim().toLowerCase()
    });
    if (error) throw error;
    if (!Array.isArray(data) || !data[0]) {
      throw new Error('تعذر التأكد من نتيجة إضافة المسؤول.');
    }

    showAdminMessage(
      data[0].already_admin
        ? 'الحساب ده لديه صلاحيات الإدارة بالفعل.'
        : 'تمت إضافة المسؤول بنجاح.',
      'success'
    );
    addAdminForm.reset();
    await loadAdminDashboardData();
  } catch (error) {
    console.error('MMETECK: تعذر إضافة مسؤول', error);
    showAdminMessage(getAdminErrorMessage(error), 'error');
  } finally {
    addAdminBtn.disabled = false;
    addAdminBtn.textContent = 'إضافة المسؤول';
  }
});

createCourseForm.addEventListener('submit', createCourse);

logoutBtn.addEventListener('click', async () => {
  if (!window.supabaseClient) {
    showAdminMessage('تعذر الاتصال بالخدمة. حدّث الصفحة وحاول مرة أخرى.', 'error');
    return;
  }

  logoutBtn.disabled = true;
  try {
    const { error } = await window.supabaseClient.auth.signOut();
    if (error) throw error;
    window.location.href = 'login.html';
  } catch (error) {
    console.error('MMETECK: تعذر تسجيل الخروج', error);
    showAdminMessage('تعذر تسجيل الخروج. حاول مرة أخرى.', 'error');
    logoutBtn.disabled = false;
  }
});

initializeAdminDashboard();
