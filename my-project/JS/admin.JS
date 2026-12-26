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
const createCategoryForm = document.getElementById('createCategoryForm');
const createCategoryBtn = document.getElementById('createCategoryBtn');
const categoryMessage = document.getElementById('categoryMessage');
const categoryListMessage = document.getElementById('categoryListMessage');
const logoutBtn = document.getElementById('logoutBtn');
const courseThumbnailBucket = 'course-thumbnails';
const courseThumbnailMaxBytes = 5 * 1024 * 1024;
const courseThumbnailExtensions = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};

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

function getCategoryFormValues(form) {
  const formData = new FormData(form);
  const name = String(formData.get('name') || '').trim();
  const icon = String(formData.get('icon') || '').trim();
  const description = String(formData.get('description') || '').trim();
  const pathTitle = String(formData.get('path_title') || '').trim();
  const pathDescription = String(formData.get('path_description') || '').trim();
  const pathSteps = String(formData.get('path_steps') || '')
    .split(/\r?\n/)
    .map((step) => step.trim())
    .filter(Boolean);

  if (!name || name.length > 100 || !icon || icon.length > 32 ||
      !description || description.length > 1000 ||
      !pathTitle || pathTitle.length > 200 ||
      !pathDescription || pathDescription.length > 2000 ||
      !pathSteps.length || pathSteps.length > 30 ||
      pathSteps.some((step) => step.length > 200)) {
    throw new Error('راجع بيانات القسم والمسار، وأضف من مرحلة إلى 30 مرحلة (200 حرف كحد أقصى لكل مرحلة).');
  }

  return {
    name,
    icon,
    description,
    path_title: pathTitle,
    path_description: pathDescription,
    path_steps: pathSteps
  };
}

function createCategoryField(name, labelText, type, value, options = {}) {
  const field = document.createElement('div');
  field.className = 'field';
  const label = document.createElement('label');
  const inputId = `category-${options.id}-${name}`;
  label.htmlFor = inputId;
  label.textContent = labelText;
  const input = document.createElement(type === 'textarea' ? 'textarea' : 'input');
  input.id = inputId;
  input.name = name;
  if (type !== 'textarea') input.type = type;
  if (type === 'textarea') input.rows = options.rows || 3;
  input.maxLength = options.maxLength || 2000;
  input.required = true;
  input.value = value ?? '';
  field.append(label, input);
  return { field, input };
}

async function createCategory(event) {
  event.preventDefault();
  if (!window.supabaseClient) {
    showMessage(categoryMessage, 'تعذر الاتصال بالخدمة. حدّث الصفحة وحاول مرة أخرى.', 'error');
    return;
  }

  let categoryData;
  try {
    categoryData = getCategoryFormValues(createCategoryForm);
  } catch (error) {
    showMessage(categoryMessage, error.message, 'error');
    return;
  }

  createCategoryBtn.disabled = true;
  createCategoryBtn.textContent = 'جاري إضافة القسم...';
  showMessage(categoryMessage, '');
  try {
    const { error } = await window.supabaseClient
      .from('categories')
      .insert(categoryData);
    if (error) throw error;

    showMessage(categoryMessage, `تمت إضافة قسم "${categoryData.name}" ومساره التعليمي.`, 'success');
    createCategoryForm.reset();
    document.getElementById('newCategoryIcon').value = '📚';
    await loadAdminDashboardData().catch((refreshError) => {
      console.error('MMETECK: تعذر تحديث لوحة الأقسام بعد الإضافة', refreshError);
      showMessage(categoryMessage, 'تمت إضافة القسم، لكن تعذر تحديث القوائم. حدّث الصفحة.', 'error');
    });
  } catch (error) {
    console.error('MMETECK: تعذر إضافة القسم', error);
    showMessage(
      categoryMessage,
      error.code === '23505' ? 'يوجد قسم بهذا الاسم بالفعل.' : 'تعذر إضافة القسم. حاول مرة أخرى.',
      'error'
    );
  } finally {
    createCategoryBtn.disabled = false;
    createCategoryBtn.textContent = 'إضافة القسم';
  }
}

function renderAdminCategories(categories) {
  const categoriesList = document.getElementById('adminCategories');
  const categoryOptions = document.getElementById('courseCategoryOptions');
  categoriesList.replaceChildren();
  categoryOptions.replaceChildren();

  categories.forEach((category) => {
    const option = document.createElement('option');
    option.value = category.name;
    categoryOptions.append(option);

    const item = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = `${category.icon} ${category.name}`;
    const summary = document.createElement('span');
    summary.textContent = category.description;
    const path = document.createElement('span');
    path.textContent = `المسار: ${category.path_title} · ${category.path_steps.length} مراحل`;
    item.append(title, summary, path);

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'btn-outline admin-action';
    editButton.textContent = 'تعديل بيانات القسم';
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'btn-outline admin-action';
    deleteButton.textContent = 'حذف القسم';
    const categoryActions = document.createElement('div');
    categoryActions.className = 'admin-course-actions';
    categoryActions.append(editButton, deleteButton);
    const form = document.createElement('form');
    form.className = 'admin-category-edit-form hidden';
    const fieldOptions = { id: category.id };
    const nameField = createCategoryField('name', 'اسم القسم', 'text', category.name, {
      ...fieldOptions,
      maxLength: 100
    });
    const iconField = createCategoryField('icon', 'الأيقونة أو الرمز', 'text', category.icon, {
      ...fieldOptions,
      maxLength: 32
    });
    const descriptionField = createCategoryField(
      'description',
      'نبذة القسم',
      'textarea',
      category.description,
      { ...fieldOptions, maxLength: 1000, rows: 3 }
    );
    const pathTitleField = createCategoryField(
      'path_title',
      'اسم المسار التعليمي',
      'text',
      category.path_title,
      { ...fieldOptions, maxLength: 200 }
    );
    const pathDescriptionField = createCategoryField(
      'path_description',
      'وصف المسار',
      'textarea',
      category.path_description,
      { ...fieldOptions, maxLength: 2000, rows: 3 }
    );
    const pathStepsField = createCategoryField(
      'path_steps',
      'مراحل المسار (مرحلة في كل سطر)',
      'textarea',
      category.path_steps.join('\n'),
      { ...fieldOptions, maxLength: 6000, rows: 5 }
    );
    form.append(
      nameField.field,
      iconField.field,
      descriptionField.field,
      pathTitleField.field,
      pathDescriptionField.field,
      pathStepsField.field
    );
    const actions = document.createElement('div');
    actions.className = 'admin-course-actions';
    const saveButton = document.createElement('button');
    saveButton.type = 'submit';
    saveButton.className = 'btn-primary admin-action';
    saveButton.textContent = 'حفظ القسم';
    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = 'btn-outline admin-action';
    cancelButton.textContent = 'إلغاء';
    actions.append(saveButton, cancelButton);
    form.append(actions);

    editButton.addEventListener('click', () => {
      form.classList.toggle('hidden');
    });
    deleteButton.addEventListener('click', async () => {
      if (!window.confirm(`تأكيد حذف القسم "${category.name}"؟ لا يمكن حذف قسم به دورات.`)) return;

      editButton.disabled = true;
      deleteButton.disabled = true;
      deleteButton.textContent = 'جاري التحقق...';
      showMessage(categoryListMessage, '');
      try {
        const { count, error: coursesError } = await window.supabaseClient
          .from('courses')
          .select('id', { count: 'exact', head: true })
          .eq('category', category.name);
        if (coursesError) throw coursesError;
        if (count === null) throw new Error('تعذر التحقق من دورات القسم.');
        if (count > 0) {
          showMessage(
            categoryListMessage,
            `لا يمكن حذف قسم "${category.name}" لوجود ${count} دورات به. انقل الدورات لقسم آخر أولاً.`,
            'error'
          );
          return;
        }

        const { data, error } = await window.supabaseClient
          .from('categories')
          .delete()
          .eq('id', category.id)
          .select('id')
          .maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('القسم غير موجود أو لا تملك صلاحية حذفه.');

        showMessage(categoryListMessage, `تم حذف قسم "${category.name}".`, 'success');
        await loadAdminDashboardData().catch((refreshError) => {
          console.error('MMETECK: تعذر تحديث لوحة الأقسام بعد الحذف', refreshError);
          showMessage(categoryListMessage, 'تم حذف القسم، لكن تعذر تحديث القوائم. حدّث الصفحة.', 'error');
        });
      } catch (error) {
        console.error('MMETECK: تعذر حذف القسم', error);
        showMessage(
          categoryListMessage,
          error.code === '23503'
            ? 'لا يمكن حذف القسم لوجود دورات مرتبطة به. انقل الدورات لقسم آخر أولاً.'
            : 'تعذر حذف القسم. حاول مرة أخرى.',
          'error'
        );
      } finally {
        editButton.disabled = false;
        deleteButton.disabled = false;
        deleteButton.textContent = 'حذف القسم';
      }
    });
    cancelButton.addEventListener('click', () => {
      form.reset();
      form.classList.add('hidden');
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      let updates;
      try {
        updates = getCategoryFormValues(form);
      } catch (error) {
        showMessage(categoryListMessage, error.message, 'error');
        return;
      }

      editButton.disabled = true;
      saveButton.disabled = true;
      cancelButton.disabled = true;
      saveButton.textContent = 'جاري الحفظ...';
      showMessage(categoryListMessage, '');
      let coursesRenamed = false;
      try {
        if (updates.name !== category.name) {
          const [nameResult, targetCoursesResult] = await Promise.all([
            window.supabaseClient.from('categories')
              .select('id')
              .eq('name', updates.name)
              .neq('id', category.id)
              .maybeSingle(),
            window.supabaseClient.from('courses')
              .select('id')
              .eq('category', updates.name)
              .limit(1)
          ]);
          if (nameResult.error) throw nameResult.error;
          if (targetCoursesResult.error) throw targetCoursesResult.error;
          if (nameResult.data || targetCoursesResult.data?.length) {
            throw new Error('اسم القسم مستخدم بالفعل في قسم أو دورات أخرى.');
          }

          const { error: renameError } = await window.supabaseClient
            .from('courses')
            .update({ category: updates.name })
            .eq('category', category.name);
          if (renameError) throw renameError;
          coursesRenamed = true;
        }

        const { data, error } = await window.supabaseClient
          .from('categories')
          .update(updates)
          .eq('id', category.id)
          .select('id')
          .maybeSingle();
        if (error || !data) {
          if (coursesRenamed) {
            const { error: rollbackError } = await window.supabaseClient
              .from('courses')
              .update({ category: category.name })
              .eq('category', updates.name);
            if (rollbackError) {
              console.error('MMETECK: تعذر استعادة أسماء تصنيفات الدورات', rollbackError);
              throw new Error('تعذر حفظ القسم ولم تنجح استعادة أسماء الدورات؛ راجع الأقسام والدورات.');
            }
          }
          throw error || new Error('لم يتم تحديث القسم.');
        }

        showMessage(categoryListMessage, `تم تحديث بيانات قسم "${updates.name}".`, 'success');
        await loadAdminDashboardData().catch((refreshError) => {
          console.error('MMETECK: تعذر تحديث لوحة الأقسام بعد التعديل', refreshError);
          showMessage(categoryListMessage, 'تم تحديث القسم، لكن تعذر تحديث القوائم. حدّث الصفحة.', 'error');
        });
      } catch (error) {
        console.error('MMETECK: تعذر تحديث بيانات القسم', error);
        showMessage(categoryListMessage, error.message || 'تعذر تحديث القسم. حاول مرة أخرى.', 'error');
      } finally {
        editButton.disabled = false;
        saveButton.disabled = false;
        cancelButton.disabled = false;
        saveButton.textContent = 'حفظ القسم';
      }
    });

    item.append(categoryActions, form);
    categoriesList.append(item);
  });

  if (!categories.length) {
    const emptyItem = document.createElement('li');
    emptyItem.textContent = 'لا توجد أقسام بعد.';
    categoriesList.append(emptyItem);
  }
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

  function createEditField(courseId, name, labelText, type, value, options = {}) {
    const field = document.createElement('div');
    field.className = 'field';
    const label = document.createElement('label');
    const inputId = `courseEdit-${courseId}-${name}`;
    label.htmlFor = inputId;
    label.textContent = labelText;
    const input = document.createElement(type === 'textarea' ? 'textarea' : 'input');
    input.id = inputId;
    input.name = name;
    if (type !== 'textarea') input.type = type;
    if (type === 'textarea') input.rows = options.rows || 3;
    input.value = value ?? '';
    ['min', 'max', 'step', 'maxLength', 'required'].forEach((attribute) => {
      if (options[attribute] !== undefined) input[attribute] = options[attribute];
    });
    field.append(label, input);
    return { field, input };
  }

  function createEditCheckbox(name, labelText, checked) {
    const label = document.createElement('label');
    label.className = 'admin-checkbox';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = name;
    input.defaultChecked = checked;
    input.checked = checked;
    const text = document.createElement('span');
    text.textContent = labelText;
    label.append(input, text);
    return { label, input };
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

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'btn-outline admin-action';
    editButton.textContent = 'تعديل البيانات';

    const editForm = document.createElement('form');
    editForm.className = 'admin-course-edit-form hidden';
    const titleField = createEditField(course.id, 'title', 'اسم الدورة', 'text', course.title, {
      maxLength: 200,
      required: true
    });
    const categoryField = createEditField(course.id, 'category', 'المجال', 'text', course.category, {
      maxLength: 100,
      required: true
    });
    categoryField.input.setAttribute('list', 'courseCategoryOptions');
    const descriptionField = createEditField(
      course.id,
      'description',
      'وصف الدورة',
      'textarea',
      course.description,
      { maxLength: 2000, rows: 4 }
    );
    const priceField = createEditField(course.id, 'price', 'السعر بالجنيه', 'number', course.price, {
      min: 0,
      step: 0.01,
      required: true
    });
    const freeCheckbox = createEditCheckbox('is_free', 'الدورة مجانية', course.is_free);
    priceField.input.disabled = freeCheckbox.input.checked;
    freeCheckbox.input.addEventListener('change', () => {
      priceField.input.disabled = freeCheckbox.input.checked;
      if (freeCheckbox.input.checked) {
        priceField.input.value = '0';
      } else if (Number(priceField.input.value) === 0) {
        priceField.input.value = '';
      }
    });
    const levelField = createEditField(course.id, 'level', 'المستوى', 'text', course.level, {
      maxLength: 100
    });
    const ratingField = createEditField(course.id, 'rating', 'التقييم من 0 إلى 5', 'number', course.rating, {
      min: 0,
      max: 5,
      step: 0.1,
      required: true
    });
    const thumbnailField = createEditField(
      course.id,
      'thumbnail_url',
      'رابط صورة الغلاف',
      'url',
      course.thumbnail_url
    );
    const thumbnailFileField = createEditField(
      course.id,
      'thumbnail_file',
      'أو ارفع صورة من الجهاز',
      'file',
      ''
    );
    thumbnailFileField.input.accept = 'image/jpeg,image/png,image/webp';
    const thumbnailHelp = document.createElement('small');
    thumbnailHelp.textContent = 'JPG أو PNG أو WebP، بحد أقصى 5 ميجابايت. الملف الجديد يستبدل الرابط.';
    thumbnailFileField.field.append(thumbnailHelp);
    const lessonCountField = createEditField(
      course.id,
      'lessons_count',
      'عدد الدروس',
      'number',
      course.lessons_count,
      { min: 0, step: 1, required: true }
    );
    const publishedCheckbox = createEditCheckbox(
      'is_published',
      'الدورة منشورة',
      course.is_published
    );
    const replaceVideosCheckbox = createEditCheckbox(
      'replace_videos',
      'تعديل روابط الفيديوهات وقائمة التشغيل'
    );
    const videosField = createEditField(
      course.id,
      'videos',
      'روابط YouTube (عنوان الدرس | وصف الدرس | الرابط، درس في كل سطر)',
      'textarea',
      '',
      { maxLength: 20000, rows: 5 }
    );
    const videosHelp = document.createElement('small');
    videosHelp.textContent = 'لن تتغير الفيديوهات إلا عند تفعيل خيار تعديلها. اترك الحقل فارغاً لمسح كل الفيديوهات وقائمة التشغيل.';
    videosField.field.append(videosHelp);
    videosField.input.disabled = true;
    replaceVideosCheckbox.input.addEventListener('change', () => {
      videosField.input.disabled = !replaceVideosCheckbox.input.checked;
    });
    editForm.append(
      titleField.field,
      categoryField.field,
      descriptionField.field,
      priceField.field,
      freeCheckbox.label,
      levelField.field,
      ratingField.field,
      thumbnailField.field,
      thumbnailFileField.field,
      lessonCountField.field,
      publishedCheckbox.label,
      replaceVideosCheckbox.label,
      videosField.field
    );

    const saveButton = document.createElement('button');
    saveButton.type = 'submit';
    saveButton.className = 'btn-primary admin-action';
    saveButton.textContent = 'حفظ البيانات';
    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = 'btn-outline admin-action';
    cancelButton.textContent = 'إلغاء';
    const editFormActions = document.createElement('div');
    editFormActions.className = 'admin-course-actions';
    editFormActions.append(saveButton, cancelButton);
    editForm.append(editFormActions);

    let existingLessons = [];
    let lessonsLoaded = false;
    editButton.addEventListener('click', async () => {
      editForm.classList.remove('hidden');
      if (lessonsLoaded) {
        titleField.input.focus();
        return;
      }

      editButton.disabled = true;
      editButton.textContent = 'جاري تحميل الفيديوهات...';
      try {
        const { data, error } = await window.supabaseClient
          .from('course_lessons')
          .select('title,description,youtube_video_id,position')
          .eq('course_id', course.id)
          .order('position', { ascending: true });
        if (error) throw error;
        existingLessons = data || [];
        const videoLines = course.youtube_playlist_id
          ? [`https://www.youtube.com/playlist?list=${course.youtube_playlist_id}`]
          : [];
        existingLessons.forEach((lesson) => {
          const description = String(lesson.description || '').replace(/\s+/g, ' ').trim();
          videoLines.push(
            `${lesson.title} | ${description} | https://www.youtube.com/watch?v=${lesson.youtube_video_id}`
          );
        });
        videosField.input.value = videoLines.join('\n');
        videosField.input.defaultValue = videosField.input.value;
        lessonsLoaded = true;
        titleField.input.focus();
      } catch (error) {
        console.error('MMETECK: تعذر تحميل فيديوهات الدورة للتعديل', error);
        replaceVideosCheckbox.input.disabled = true;
        showMessage(courseMessage, 'تعذر تحميل الفيديوهات؛ يمكنك تعديل بيانات الدورة الأخرى دون تغييرها.', 'error');
      } finally {
        editButton.disabled = false;
        editButton.textContent = 'تعديل البيانات';
      }
    });
    cancelButton.addEventListener('click', () => {
      editForm.reset();
      priceField.input.disabled = freeCheckbox.input.checked;
      videosField.input.disabled = true;
      editForm.classList.add('hidden');
    });
    editForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const formData = new FormData(editForm);
      const isFree = freeCheckbox.input.checked;
      const price = isFree ? 0 : Number(formData.get('price'));
      const rating = Number(formData.get('rating'));
      const lessonsCount = Number(formData.get('lessons_count'));
      const titleValue = String(formData.get('title') || '').trim();
      const categoryValue = String(formData.get('category') || '').trim();
      let thumbnailUrl;
      let thumbnailFile;
      let youtubeContent;
      const replaceVideos = replaceVideosCheckbox.input.checked;

      if (!titleValue || !categoryValue || !Number.isFinite(price) || price < 0 ||
          (!isFree && price === 0) ||
          !Number.isFinite(rating) || rating < 0 || rating > 5 ||
          !Number.isSafeInteger(lessonsCount) || lessonsCount < 0) {
        showMessage(courseMessage, 'راجع الاسم والمجال والسعر والتقييم وعدد الدروس.', 'error');
        return;
      }
      if (replaceVideos && !lessonsLoaded) {
        showMessage(courseMessage, 'تعذر تحميل الفيديوهات الحالية؛ حدّث الصفحة ثم حاول مرة أخرى.', 'error');
        return;
      }

      try {
        thumbnailFile = getCourseThumbnailFile(formData.get('thumbnail_file'));
        thumbnailUrl = thumbnailFile
          ? null
          : getCourseThumbnailUrl(String(formData.get('thumbnail_url') || ''));
        if (replaceVideos) {
          const videoInput = String(formData.get('videos') || '').trim();
          youtubeContent = videoInput
            ? parseYouTubeVideos(videoInput)
            : { playlistId: null, videos: [] };
          if (youtubeContent.videos.some((lesson) => !lesson.description)) {
            throw new Error('أضف وصفاً لكل درس بصيغة: عنوان الدرس | وصف الدرس | رابط الفيديو.');
          }
        }
      } catch (error) {
        showMessage(courseMessage, error.message || 'راجع روابط الفيديوهات وصورة الغلاف.', 'error');
        return;
      }

      saveButton.disabled = true;
      cancelButton.disabled = true;
      saveButton.textContent = 'جاري الحفظ...';
      editButton.disabled = true;
      showMessage(courseMessage, '');
      let videosReplaced = false;
      let uploadedThumbnailPath = null;

      try {
        if (thumbnailFile) {
          const uploadedThumbnail = await uploadCourseThumbnail(thumbnailFile);
          thumbnailUrl = uploadedThumbnail.url;
          uploadedThumbnailPath = uploadedThumbnail.path;
        }

        if (replaceVideos) {
          const { error: deleteLessonsError } = await window.supabaseClient
            .from('course_lessons')
            .delete()
            .eq('course_id', course.id);
          if (deleteLessonsError) throw deleteLessonsError;

          if (youtubeContent.videos.length) {
            const { error: insertLessonsError } = await window.supabaseClient
              .from('course_lessons')
              .insert(youtubeContent.videos.map((lesson) => ({
                ...lesson,
                course_id: course.id
              })));
            if (insertLessonsError) {
              const { error: restoreError } = existingLessons.length
                ? await window.supabaseClient
                  .from('course_lessons')
                  .insert(existingLessons.map((lesson) => ({
                    ...lesson,
                    course_id: course.id
                  })))
                : { error: null };
              if (restoreError) {
                console.error('MMETECK: تعذر استعادة فيديوهات الدورة بعد فشل الحفظ', restoreError);
                throw new Error('تعذر حفظ الفيديوهات ولم تنجح استعادة النسخة السابقة. راجع محتوى الدورة.');
              }
              throw insertLessonsError;
            }
          }
          videosReplaced = true;
        }

        const { data, error } = await window.supabaseClient
          .from('courses')
          .update({
            title: titleValue,
            category: categoryValue,
            description: String(formData.get('description') || '').trim(),
            price,
            is_free: isFree,
            is_published: publishedCheckbox.input.checked,
            thumbnail_url: thumbnailUrl,
            rating,
            lessons_count: lessonsCount,
            level: String(formData.get('level') || '').trim() || 'كل المستويات',
            ...(replaceVideos ? { youtube_playlist_id: youtubeContent.playlistId } : {})
          })
          .eq('id', course.id)
          .select('id')
          .maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('لم يتم تحديث بيانات الدورة.');
        uploadedThumbnailPath = null;
      } catch (error) {
        console.error('MMETECK: تعذر تحديث بيانات الدورة', error);
        let errorMessage = error.message || 'تعذر تحديث بيانات الدورة. حاول مرة أخرى.';
        if (uploadedThumbnailPath) {
          try {
            await removeCourseThumbnail(uploadedThumbnailPath);
          } catch (cleanupError) {
            console.error('MMETECK: تعذر تنظيف صورة الغلاف بعد فشل تحديث الدورة', cleanupError);
            errorMessage = 'تعذر حفظ الدورة وتعذر تنظيف صورة الغلاف الجديدة. راجع التخزين قبل إعادة المحاولة.';
          }
        }
        if (videosReplaced) {
          const { error: deleteCurrentError } = await window.supabaseClient
            .from('course_lessons')
            .delete()
            .eq('course_id', course.id);
          const { error: restoreError } = deleteCurrentError || !existingLessons.length
            ? { error: deleteCurrentError }
            : await window.supabaseClient
              .from('course_lessons')
              .insert(existingLessons.map((lesson) => ({
                ...lesson,
                course_id: course.id
              })));
          if (deleteCurrentError || restoreError) {
            console.error('MMETECK: تعذر استعادة فيديوهات الدورة بعد فشل تحديث البيانات', deleteCurrentError || restoreError);
            errorMessage = 'تعذر تحديث البيانات ولم تنجح استعادة الفيديوهات السابقة. راجع محتوى الدورة.';
          }
        }
        showMessage(courseMessage, errorMessage, 'error');
        saveButton.disabled = false;
        cancelButton.disabled = false;
        saveButton.textContent = 'حفظ البيانات';
        editButton.disabled = false;
        return;
      }

      showMessage(courseMessage, `تم تحديث بيانات دورة "${titleValue}".`, 'success');
      await loadAdminDashboardData().catch((refreshError) => {
        console.error('MMETECK: تعذر تحديث قائمة الدورات بعد تعديل البيانات', refreshError);
        showMessage(courseMessage, 'تم تحديث الدورة، لكن تعذر تحديث القائمة. حدّث الصفحة.', 'error');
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

    const addLessonButton = document.createElement('button');
    addLessonButton.type = 'button';
    addLessonButton.className = 'btn-outline admin-action';
    addLessonButton.textContent = 'إضافة درس';

    const addLessonForm = document.createElement('form');
    addLessonForm.className = 'admin-course-add-lesson-form hidden';
    const newLessonTitleField = createEditField(
      course.id,
      'new_lesson_title',
      'اسم الدرس',
      'text',
      '',
      { maxLength: 200, required: true }
    );
    const newLessonDescriptionField = createEditField(
      course.id,
      'new_lesson_description',
      'وصف الدرس',
      'textarea',
      '',
      { maxLength: 2000, rows: 3, required: true }
    );
    const newLessonUrlField = createEditField(
      course.id,
      'new_lesson_url',
      'رابط فيديو YouTube',
      'url',
      '',
      { required: true }
    );
    const addLessonSaveButton = document.createElement('button');
    addLessonSaveButton.type = 'submit';
    addLessonSaveButton.className = 'btn-primary admin-action';
    addLessonSaveButton.textContent = 'حفظ الدرس';
    const addLessonCancelButton = document.createElement('button');
    addLessonCancelButton.type = 'button';
    addLessonCancelButton.className = 'btn-outline admin-action';
    addLessonCancelButton.textContent = 'إلغاء';
    const addLessonActions = document.createElement('div');
    addLessonActions.className = 'admin-course-actions';
    addLessonActions.append(addLessonSaveButton, addLessonCancelButton);
    addLessonForm.append(
      newLessonTitleField.field,
      newLessonDescriptionField.field,
      newLessonUrlField.field,
      addLessonActions
    );

    addLessonButton.addEventListener('click', () => {
      addLessonForm.classList.toggle('hidden');
      if (!addLessonForm.classList.contains('hidden')) {
        newLessonTitleField.input.focus();
      }
    });
    addLessonCancelButton.addEventListener('click', () => {
      addLessonForm.reset();
      addLessonForm.classList.add('hidden');
    });
    addLessonForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const lessonTitle = newLessonTitleField.input.value.trim();
      const lessonDescription = newLessonDescriptionField.input.value
        .trim()
        .replace(/\s*\r?\n\s*/g, ' ');
      let parsedVideo;
      try {
        const parsed = parseYouTubeVideos(
          `${lessonTitle} | ${lessonDescription} | ${newLessonUrlField.input.value.trim()}`
        );
        if (parsed.playlistId || parsed.videos.length !== 1) {
          throw new Error('أدخل رابط فيديو واحداً، وليس رابط قائمة تشغيل.');
        }
        parsedVideo = parsed.videos[0];
      } catch (error) {
        showMessage(courseMessage, error.message || 'راجع عنوان الدرس ورابط الفيديو.', 'error');
        return;
      }

      addLessonSaveButton.disabled = true;
      addLessonCancelButton.disabled = true;
      addLessonSaveButton.textContent = 'جاري الحفظ...';
      showMessage(courseMessage, '');
      let insertedLessonId = null;
      try {
        const [currentCourseResult, lastLessonResult] = await Promise.all([
          window.supabaseClient.from('courses')
            .select('lessons_count')
            .eq('id', course.id)
            .maybeSingle(),
          window.supabaseClient.from('course_lessons')
            .select('position')
            .eq('course_id', course.id)
            .order('position', { ascending: false })
            .limit(1)
            .maybeSingle()
        ]);
        if (currentCourseResult.error) throw currentCourseResult.error;
        if (lastLessonResult.error) throw lastLessonResult.error;
        if (!currentCourseResult.data) throw new Error('الدورة غير موجودة.');

        const currentCount = Number(currentCourseResult.data.lessons_count || 0);
        const nextCount = currentCount + 1;
        const nextPosition = Number(lastLessonResult.data?.position || 0) + 1;
        if (!Number.isSafeInteger(nextCount) || nextCount > 2147483647 ||
            !Number.isSafeInteger(nextPosition) || nextPosition > 2147483647) {
          throw new Error('وصل عدد الدروس إلى الحد الأقصى المسموح.');
        }

        const { data: insertedLesson, error: insertError } = await window.supabaseClient
          .from('course_lessons')
          .insert({
            course_id: course.id,
            title: lessonTitle,
            description: lessonDescription,
            youtube_video_id: parsedVideo.youtube_video_id,
            position: nextPosition
          })
          .select('id')
          .single();
        if (insertError) throw insertError;
        insertedLessonId = insertedLesson.id;

        const { data: updatedCourse, error: updateError } = await window.supabaseClient
          .from('courses')
          .update({ lessons_count: nextCount })
          .eq('id', course.id)
          .eq('lessons_count', currentCount)
          .select('id')
          .maybeSingle();
        if (updateError || !updatedCourse) {
          const { error: rollbackError } = await window.supabaseClient
            .from('course_lessons')
            .delete()
            .eq('id', insertedLessonId);
          if (rollbackError) {
            console.error('MMETECK: تعذر إلغاء الدرس بعد فشل تحديث عدد الدروس', rollbackError);
            throw new Error('تعذر تحديث عدد الدروس، ولم تنجح إزالة الدرس المضاف. راجع محتوى الدورة.');
          }
          throw updateError || new Error('تعذر تحديث عدد الدروس.');
        }

        showMessage(courseMessage, `تمت إضافة "${lessonTitle}" إلى دورة "${course.title}". يمكنك إضافة درس آخر الآن.`, 'success');
        addLessonForm.reset();
        newLessonTitleField.input.focus();
      } catch (error) {
        console.error('MMETECK: تعذر إضافة درس للدورة', error);
        showMessage(courseMessage, error.message || 'تعذر إضافة الدرس. حاول مرة أخرى.', 'error');
      } finally {
        addLessonSaveButton.disabled = false;
        addLessonCancelButton.disabled = false;
        addLessonSaveButton.textContent = 'حفظ الدرس';
      }
    });

    const courseActions = document.createElement('div');
    courseActions.className = 'admin-course-actions';
    courseActions.append(editButton, addLessonButton, publishButton, deleteButton);

    item.append(
      title,
      category,
      status,
      priceInfo,
      courseActions,
      editForm,
      addLessonForm
    );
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
    const parts = entry.split('|').map((part) => part.trim());
    const title = parts.length >= 2 ? parts[0] : '';
    const description = parts.length >= 3 ? parts.slice(1, -1).join(' | ').trim() : '';
    const rawUrl = parts.length >= 3
      ? parts[parts.length - 1]
      : parts.length === 2
      ? parts[1]
      : entry;
    if (description.length > 2000) {
      throw new Error('وصف الدرس يجب ألا يتجاوز 2000 حرف.');
    }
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
    if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      videos.push({
        title: (title || `الدرس ${videos.length + 1}`).slice(0, 200),
        description,
        youtube_video_id: videoId,
        position: videos.length + 1
      });
      if (videos.length > 100) throw new Error('الحد الأقصى 100 فيديو منفرد لكل دورة.');
      return;
    }

    if (!listId) {
      throw new Error(`تعذر استخراج معرّف فيديو YouTube من الرابط: ${rawUrl}`);
    }
    if (!/^[A-Za-z0-9_-]{2,100}$/.test(listId)) {
      throw new Error('رابط قائمة التشغيل غير صحيح.');
    }
    if (playlistId && playlistId !== listId) {
      throw new Error('أضف قائمة تشغيل واحدة فقط لكل دورة.');
    }
    playlistId = listId;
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

function getCourseThumbnailFile(value) {
  if (!(value instanceof File) || value.size === 0) return null;
  if (!Object.prototype.hasOwnProperty.call(courseThumbnailExtensions, value.type)) {
    throw new Error('صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WebP.');
  }
  if (value.size > courseThumbnailMaxBytes) {
    throw new Error('حجم صورة الغلاف يجب ألا يتجاوز 5 ميجابايت.');
  }
  return value;
}

async function uploadCourseThumbnail(file) {
  const extension = courseThumbnailExtensions[file.type];
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await window.supabaseClient.storage
    .from(courseThumbnailBucket)
    .upload(path, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false
    });
  if (error) {
    console.error('MMETECK: تعذر رفع صورة غلاف الدورة', error);
    throw new Error('تعذر رفع صورة الغلاف. تحقق من اتصالك وصلاحيات التخزين وحاول مرة أخرى.');
  }

  const { data } = window.supabaseClient.storage
    .from(courseThumbnailBucket)
    .getPublicUrl(path);
  if (!data?.publicUrl) {
    try {
      await removeCourseThumbnail(path);
    } catch (cleanupError) {
      console.error('MMETECK: تعذر تنظيف صورة الغلاف بعد فشل استخراج رابطها', cleanupError);
    }
    throw new Error('تم رفع الصورة لكن تعذر إنشاء رابطها. حاول مرة أخرى.');
  }
  return { path, url: data.publicUrl };
}

async function removeCourseThumbnail(path) {
  const { error } = await window.supabaseClient.storage
    .from(courseThumbnailBucket)
    .remove([path]);
  if (error) throw error;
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
  let thumbnailFile;
  let lessonsCount;
  try {
    youtubeContent = parseYouTubeVideos(String(formData.get('videos') || ''));
    if (youtubeContent.videos.some((lesson) => !lesson.description)) {
      throw new Error('أضف وصفاً لكل درس بصيغة: عنوان الدرس | وصف الدرس | رابط الفيديو.');
    }
    thumbnailFile = getCourseThumbnailFile(formData.get('thumbnail_file'));
    thumbnailUrl = thumbnailFile
      ? null
      : getCourseThumbnailUrl(String(formData.get('thumbnail_url') || ''));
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
  let uploadedThumbnailPath = null;
  try {
    if (thumbnailFile) {
      const uploadedThumbnail = await uploadCourseThumbnail(thumbnailFile);
      thumbnailUrl = uploadedThumbnail.url;
      uploadedThumbnailPath = uploadedThumbnail.path;
    }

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
    let message;
    if (thumbnailFile && !uploadedThumbnailPath && !createdCourseId) {
      message = error.message || 'تعذر رفع صورة الغلاف. حاول مرة أخرى.';
    } else if (createdCourseId) {
      message = 'تم إنشاء الدورة، لكن تعذر تحديث قائمة الإدارة. حدّث الصفحة للتحقق منها.';
    } else {
      message = 'تعذر إنشاء الدورة. تأكد من إعداد ترحيلات قاعدة البيانات والتخزين ثم حاول مرة أخرى.';
    }
    if (uploadedThumbnailPath && !createdCourseId) {
      try {
        await removeCourseThumbnail(uploadedThumbnailPath);
      } catch (cleanupError) {
        console.error('MMETECK: تعذر تنظيف صورة الغلاف بعد فشل إنشاء الدورة', cleanupError);
        message = 'تعذر إنشاء الدورة وتعذر تنظيف صورة الغلاف الجديدة. راجع التخزين قبل إعادة المحاولة.';
      }
    }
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
  const [courseCountResult, publishedResult, coursesResult, categoriesResult, adminsResult, usersResult] = await Promise.all([
    window.supabaseClient.from('courses').select('id', { count: 'exact', head: true }),
    window.supabaseClient.from('courses').select('id', { count: 'exact', head: true })
      .eq('is_published', true),
    window.supabaseClient.from('courses')
      .select('id,title,category,description,is_published,price,is_free,thumbnail_url,rating,lessons_count,level,youtube_playlist_id')
      .order('created_at', { ascending: false }),
    window.supabaseClient.from('categories')
      .select('id,name,icon,description,path_title,path_description,path_steps')
      .order('name', { ascending: true }),
    window.supabaseClient.rpc('list_admins'),
    window.supabaseClient.rpc('list_admin_users')
  ]);

  const failedResult = [courseCountResult, publishedResult, coursesResult, categoriesResult, adminsResult, usersResult]
    .find((result) => result.error);
  if (failedResult) throw failedResult.error;

  const admins = adminsResult.data || [];
  const users = usersResult.data || [];
  document.getElementById('courseCount').textContent = String(courseCountResult.count ?? 0);
  document.getElementById('publishedCourseCount').textContent = String(publishedResult.count ?? 0);
  document.getElementById('adminCount').textContent = String(admins.length);
  renderAdmins(admins);
  renderCourses(coursesResult.data || []);
  renderAdminCategories(categoriesResult.data || []);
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
createCategoryForm.addEventListener('submit', createCategory);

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
