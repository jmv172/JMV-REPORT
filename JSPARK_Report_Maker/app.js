/* J-SPARK Report Maker — browser application */
(() => {
  const cfg = window.JSPARK_CONFIG || {};
  const configured = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_URL.includes("PASTE_") && !cfg.SUPABASE_ANON_KEY.includes("PASTE_");
  const $ = (id) => document.getElementById(id);
  const authView = $("authView"), appView = $("appView"), pageContent = $("pageContent");
  let db = null, currentUser = null, profile = null, school = null, currentPage = "overview";
  let classes = [], subjects = [], teachers = [];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),3500)}
  function fail(error){console.error(error);toast(error?.message || "Something went wrong. Please try again.")}
  function isDOS(){return profile?.role==="dos"}
  function showAuth(){authView.classList.remove("hidden");appView.classList.add("hidden")}
  function showApp(){authView.classList.add("hidden");appView.classList.remove("hidden")}
  function setPage(page){currentPage=page;document.querySelectorAll(".nav-link[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("pageTitle").textContent=({overview:"Overview",classes:"Classes & Students",subjects:"Subjects",teachers:"Teachers",marks:"Marks",reports:"Report Cards",settings:"School Settings"})[page]||"Overview";renderPage()}
  async function loadProfile(){
    const {data,error}=await db.from("profiles").select("id,school_id,full_name,role").eq("id",currentUser.id).single();
    if(error) throw error; profile=data;
    if(profile.school_id){const r=await db.from("schools").select("id,name").eq("id",profile.school_id).single();if(r.error)throw r.error;school=r.data}
    $("userLabel").textContent=`${profile.full_name || currentUser.email} • ${profile.role.toUpperCase()}`;
    $("rolePill").textContent=profile.role.toUpperCase();
    document.querySelectorAll('[data-page="teachers"],[data-page="settings"]').forEach(x=>x.classList.toggle("hidden",!isDOS()));
  }
  async function refreshData(){
    if(!profile?.school_id){classes=[];subjects=[];teachers=[];return}
    let r=await db.from("classes").select("id,name,academic_year,created_at").eq("school_id",profile.school_id).order("name");
    if(r.error)throw r.error;classes=r.data||[];
    r=await db.from("subjects").select("id,name,code").eq("school_id",profile.school_id).order("name");
    if(r.error)throw r.error;subjects=r.data||[];
    if(isDOS()){r=await db.from("profiles").select("id,full_name,email,role").eq("school_id",profile.school_id).eq("role","teacher").order("full_name");if(r.error)throw r.error;teachers=r.data||[]}
  }
  async function countStudents(classId){
    const {count,error}=await db.from("students").select("id",{count:"exact",head:true}).eq("class_id",classId);
    if(error)throw error;return count||0;
  }
  async function renderPage(){
    try{
      await refreshData();
      if(currentPage==="overview")return renderOverview();
      if(currentPage==="classes")return renderClasses();
      if(currentPage==="subjects")return renderSubjects();
      if(currentPage==="teachers")return renderTeachers();
      if(currentPage==="marks")return renderMarks();
      if(currentPage==="reports")return renderReports();
      if(currentPage==="settings")return renderSettings();
    }catch(e){fail(e);pageContent.innerHTML='<div class="empty">Could not load this section. Check your database setup and access policies.</div>'}
  }
  async function renderOverview(){
    let studentCount=0;for(const c of classes)studentCount+=await countStudents(c.id);
    const greeting=profile.full_name?`Welcome, ${esc(profile.full_name)}`:"Welcome to your school workspace";
    pageContent.innerHTML=`<div class="welcome"><p class="eyebrow">${esc(school?.name||"SCHOOL WORKSPACE")}</p><h3>${greeting}</h3><p class="muted">Here is a summary of your school workspace.</p></div>
    <div class="stats"><div class="stat"><small>Total classes</small><strong>${classes.length}</strong></div><div class="stat"><small>Total students</small><strong>${studentCount}</strong></div><div class="stat"><small>Subjects</small><strong>${subjects.length}</strong></div><div class="stat"><small>Teachers</small><strong>${isDOS()?teachers.length:"—"}</strong></div></div>
    <div class="grid-2"><section class="panel"><div class="panel-head"><h3>Quick actions</h3></div><div class="actions">${isDOS()?'<button class="primary" id="goAddClass">＋ Add class</button><button class="secondary" id="goSubject">＋ Add subject</button>':''}<button class="secondary" id="goReports">View report cards</button></div></section><section class="panel"><h3>Getting started</h3><p class="muted tiny">Create your classes first. Each new class will then display its own student-list upload action. Add subjects and assign teachers before entering marks.</p></section></div>`;
    $("goAddClass")?.addEventListener("click",()=>setPage("classes"));$("goSubject")?.addEventListener("click",()=>setPage("subjects"));$("goReports").onclick=()=>setPage("reports");
  }
  async function renderClasses(){
    const cards=await Promise.all(classes.map(async c=>{const n=await countStudents(c.id);return `<article class="class-card"><div class="panel-head"><h3>${esc(c.name)}</h3><span class="tag">${n} STUDENTS</span></div><p>Academic year: ${esc(c.academic_year||"Not set")}</p><div class="class-actions">${isDOS()?`<button class="primary upload-btn" data-class="${c.id}">⇧ Upload student list</button>`:""}<button class="secondary view-btn" data-class="${c.id}">View students</button></div></article>`}));
    pageContent.innerHTML=`${isDOS()?`<section class="panel"><div class="panel-head"><h3>Add a class</h3><span class="tag">DOS ONLY</span></div><form id="classForm" class="inline-form"><label>Class name<input id="className" placeholder="e.g. S5 Science" required maxlength="60"></label><label>Academic year<input id="academicYear" placeholder="e.g. 2026" maxlength="20"></label><button class="primary" type="submit">＋ Add class</button></form><p class="upload-help">After you add a class, its card appears below with the <b>Upload student list</b> button.</p></section>`:""}
    <section class="panel"><div class="panel-head"><h3>Your classes</h3><span class="muted tiny">${classes.length} classes</span></div>${cards.length?`<div class="class-list">${cards.join("")}</div>`:'<div class="empty">No classes have been created yet.</div>'}</section>`;
    $("classForm")?.addEventListener("submit",addClass);
    document.querySelectorAll(".upload-btn").forEach(b=>b.addEventListener("click",()=>uploadStudents(b.dataset.class)));
    document.querySelectorAll(".view-btn").forEach(b=>b.addEventListener("click",()=>viewStudents(b.dataset.class)));
  }
  async function addClass(e){
    e.preventDefault();const name=$("className").value.trim(),year=$("academicYear").value.trim();
    if(!name)return;
    const {error}=await db.from("classes").insert({school_id:profile.school_id,name,academic_year:year||null});
    if(error)return fail(error);toast("Class created. You can now upload its student list.");await renderClasses();
  }
  function uploadStudents(classId){
    const c=classes.find(x=>x.id===classId);if(!c)return;
    const panel=document.createElement("section");panel.className="panel";panel.id="uploadPanel";
    panel.innerHTML=`<div class="panel-head"><h3>Upload students — ${esc(c.name)}</h3><button class="secondary" id="closeUpload">Close</button></div>
      <p class="upload-help">Upload a CSV file with headings: <b>student_number, student_id, full_name, gender</b>. Student number and full name are required; student ID and gender are optional.</p>
      <label>Choose student CSV file<input type="file" id="studentCsv" accept=".csv,text/csv"></label><div class="actions" style="margin-top:14px"><button class="primary" id="importCsv">Import student list</button><button class="secondary" id="sampleCsv">Download sample CSV</button></div><p class="tiny muted" id="uploadStatus"></p>`;
    pageContent.prepend(panel);$("closeUpload").onclick=()=>panel.remove();$("sampleCsv").onclick=downloadSample;
    $("importCsv").onclick=()=>importCsv(classId);
    panel.scrollIntoView({behavior:"smooth",block:"start"});
  }
  function downloadSample(){const blob=new Blob(["student_number,student_id,full_name,gender\nS001,JS001,Example Student,Other\nS002,JS002,Another Student,Other\n"],{type:"text/csv"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="jspark-student-list-template.csv";a.click();URL.revokeObjectURL(a.href)}
  function parseCSV(text){
    const rows=[];let row=[],field="",quoted=false;
    for(let i=0;i<text.length;i++){const ch=text[i],next=text[i+1];if(ch==='"'&&quoted&&next==='"'){field+='"';i++}else if(ch==='"'){quoted=!quoted}else if(ch===','&&!quoted){row.push(field.trim());field=""}else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&next==='\n')i++;row.push(field.trim());if(row.some(x=>x))rows.push(row);row=[];field=""}else field+=ch}
    row.push(field.trim());if(row.some(x=>x))rows.push(row);return rows;
  }
  async function importCsv(classId){
    const file=$("studentCsv").files[0];if(!file)return toast("Choose a CSV file first.");
    try{
      const rows=parseCSV(await file.text());if(rows.length<2)throw new Error("The CSV has no student rows.");
      const headers=rows[0].map(x=>x.toLowerCase().replace(/\\s+/g,"_"));
      const numberIndex=headers.indexOf("student_number"),nameIndex=headers.indexOf("full_name"),genderIndex=headers.indexOf("gender");
      if(numberIndex<0||nameIndex<0)throw new Error("Required headings: student_number and full_name.");
      const payload=rows.slice(1).map(r=>({school_id:profile.school_id,class_id:classId,student_number:r[numberIndex]||null,student_id:(headers.indexOf("student_id")>=0?(r[headers.indexOf("student_id")]||null):null),full_name:r[nameIndex]||"",gender:genderIndex>=0?(r[genderIndex]||null):null})).filter(x=>x.full_name);
      if(!payload.length)throw new Error("No valid student names were found.");
      $("uploadStatus").textContent=`Importing ${payload.length} students…`;
      const {error}=await db.from("students").upsert(payload,{onConflict:"school_id,student_number"});
      if(error)throw error;toast(`${payload.length} student records imported.`);await renderClasses();
    }catch(e){$("uploadStatus").textContent=e.message;fail(e)}
  }
  async function viewStudents(classId){
    const c=classes.find(x=>x.id===classId);const {data,error}=await db.from("students").select("student_number,full_name,gender").eq("class_id",classId).order("full_name");
    if(error)return fail(error);
    pageContent.innerHTML=`<section class="panel"><div class="panel-head"><h3>${esc(c?.name||"Class")} — Students</h3><button class="secondary" id="backClasses">← Back to classes</button></div>${data?.length?`<div class="table-wrap"><table><thead><tr><th>Student number</th><th>Full name</th><th>Gender</th></tr></thead><tbody>${data.map(s=>`<tr><td>${esc(s.student_number||"—")}</td><td>${esc(s.full_name)}</td><td>${esc(s.gender||"—")}</td></tr>`).join("")}</tbody></table></div>`:'<div class="empty">No students in this class yet.</div>'}</section>`;
    $("backClasses").onclick=()=>setPage("classes");
  }
  async function renderSubjects(){
    pageContent.innerHTML=`${isDOS()?`<section class="panel"><div class="panel-head"><h3>Add a subject</h3></div><form id="subjectForm" class="inline-form"><label>Subject name<input id="subjectName" required placeholder="e.g. Mathematics"></label><label>Subject code<input id="subjectCode" placeholder="e.g. MAT"></label><button class="primary">＋ Add subject</button></form></section>`:""}<section class="panel"><h3>Subjects</h3>${subjects.length?`<div class="table-wrap"><table><thead><tr><th>Subject</th><th>Code</th></tr></thead><tbody>${subjects.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.code||"—")}</td></tr>`).join("")}</tbody></table></div>`:'<div class="empty">No subjects have been added.</div>'}</section>`;
    $("subjectForm")?.addEventListener("submit",async e=>{e.preventDefault();const {error}=await db.from("subjects").insert({school_id:profile.school_id,name:$("subjectName").value.trim(),code:$("subjectCode").value.trim()||null});if(error)return fail(error);toast("Subject added.");renderSubjects()});
  }
  async function renderTeachers(){
    if(!isDOS())return pageContent.innerHTML='<div class="empty">Only the DOS can manage teacher accounts.</div>';
    const {data:rawAssignments,error:assignError}=await db.from("teacher_assignments").select("id,teacher_id,class_id,subject_id").eq("school_id",profile.school_id);
    if(assignError)throw assignError;
    const assignments=(rawAssignments||[]).map(a=>({...a,profiles:teachers.find(t=>t.id===a.teacher_id),classes:classes.find(c=>c.id===a.class_id),subjects:subjects.find(x=>x.id===a.subject_id)}));
    pageContent.innerHTML=`<section class="panel"><div class="panel-head"><h3>Create teacher account</h3><span class="tag">DOS ONLY</span></div><form id="teacherForm" class="grid-2"><label>Teacher full name<input id="teacherName" required></label><label>Teacher email<input id="teacherEmail" type="email" required></label><label>Temporary password<input id="teacherPassword" type="password" minlength="8" required></label><div style="align-self:end"><button class="primary">Create teacher</button></div></form><p class="upload-help">The teacher should sign in and change the temporary password. Account creation uses a secure Supabase Edge Function.</p></section>
    <section class="panel"><div class="panel-head"><h3>Assign teacher to class and subject</h3></div><form id="assignmentForm" class="grid-2"><label>Teacher<select id="assignTeacher">${teachers.map(t=>`<option value="${t.id}">${esc(t.full_name)}</option>`).join("")}</select></label><label>Class<select id="assignClass">${classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label><label>Subject<select id="assignSubject">${subjects.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select></label><div style="align-self:end"><button class="primary">Save assignment</button></div></form></section>
    <section class="panel"><h3>Teacher accounts</h3>${teachers.length?`<div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th></tr></thead><tbody>${teachers.map(t=>`<tr><td>${esc(t.full_name)}</td><td>${esc(t.email||"—")}</td></tr>`).join("")}</tbody></table></div>`:'<div class="empty">No teacher accounts yet.</div>'}</section>
    <section class="panel"><h3>Current assignments</h3>${assignments?.length?`<div class="table-wrap"><table><thead><tr><th>Teacher</th><th>Class</th><th>Subject</th><th></th></tr></thead><tbody>${assignments.map(a=>`<tr><td>${esc(a.profiles?.full_name||"Teacher")}</td><td>${esc(a.classes?.name||"Class")}</td><td>${esc(a.subjects?.name||"Subject")}</td><td><button class="danger remove-assignment" data-id="${a.id}">Remove</button></td></tr>`).join("")}</tbody></table></div>`:'<div class="empty">No assignments created.</div>'}</section>`;
    $("teacherForm").onsubmit=async e=>{e.preventDefault();try{const {data,error}=await db.functions.invoke("create-teacher",{body:{email:$("teacherEmail").value.trim(),password:$("teacherPassword").value,full_name:$("teacherName").value.trim()}});if(error)throw error;toast("Teacher account created.");await refreshData();await renderTeachers()}catch(err){fail(err)}};
    $("assignmentForm").onsubmit=async e=>{e.preventDefault();try{const {error}=await db.from("teacher_assignments").insert({school_id:profile.school_id,teacher_id:$("assignTeacher").value,class_id:$("assignClass").value,subject_id:$("assignSubject").value});if(error)throw error;toast("Teacher assignment saved.");renderTeachers()}catch(err){fail(err)}};
    document.querySelectorAll(".remove-assignment").forEach(b=>b.onclick=async()=>{if(!confirm("Remove this teacher assignment?"))return;const {error}=await db.from("teacher_assignments").delete().eq("id",b.dataset.id);if(error)return fail(error);toast("Assignment removed.");renderTeachers()});
  }
  async function ensureTerms(){
    const wanted=["Term 1","Term 2","Term 3"];
    for(const name of wanted){
      if(!window.__termCache?.some(t=>t.name===name)){
        const {data,error}=await db.from("assessment_periods").select("id,name").eq("school_id",profile.school_id).eq("name",name).maybeSingle();
        if(error)throw error;
        if(data){window.__termCache=window.__termCache||[];window.__termCache.push(data)}
      }
    }
    return window.__termCache||[];
  }
  async function loadTerms(){
    const {data,error}=await db.from("assessment_periods").select("id,name,academic_year").eq("school_id",profile.school_id).order("name");
    if(error)throw error;window.__termCache=data||[];return window.__termCache;
  }
  async function renderMarks(){
    const terms=await loadTerms();
    let allowedClasses=classes, allowedSubjects=subjects;
    if(!isDOS()){
      const {data,error}=await db.from("teacher_assignments").select("class_id,subject_id").eq("teacher_id",currentUser.id);
      if(error)throw error;
      const classIds=[...new Set((data||[]).map(x=>x.class_id))], subjectIds=[...new Set((data||[]).map(x=>x.subject_id))];
      allowedClasses=classes.filter(c=>classIds.includes(c.id));allowedSubjects=subjects.filter(x=>subjectIds.includes(x.id));
    }
    pageContent.innerHTML=`<section class="panel"><div class="panel-head"><h3>Term setup</h3><span class="tag">3 TERMS</span></div><p class="upload-help">Create the three reporting periods once for the academic year. The report generator will automatically include earlier terms in later-term reports.</p><div class="actions">${isDOS()?`<button class="secondary" id="createTerms">Create missing Term 1, Term 2 and Term 3</button>`:"Ask the DOS to create the reporting terms."}</div><p class="tiny muted">Existing terms: ${terms.map(t=>esc(t.name)).join(", ")||"None yet"}</p></section>
    <section class="panel"><div class="panel-head"><h3>Enter student marks</h3></div><form id="markForm" class="grid-2">
      <label>Class<select id="markClass" required>${allowedClasses.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>
      <label>Subject<select id="markSubject" required>${allowedSubjects.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select></label>
      <label>Term<select id="markTerm" required>${terms.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join("")}</select></label>
      <label>Student<select id="markStudent" required></select></label>
      <label>Assessment name<input id="assessmentName" placeholder="e.g. Mid-term test" required maxlength="80"></label>
      <div class="form-row"><label>Score<input id="markScore" type="number" min="0" step="0.01" required></label><label>Out of<input id="markMax" type="number" min="0.01" step="0.01" value="100" required></label></div>
      <label>Subject comment (optional)<input id="markComment" maxlength="180" placeholder="Teacher comment for this subject"></label><div><button class="primary" type="submit">Save mark</button></div>
    </form><p class="upload-help">Name assessments with the word Test (for example, Test 1) or Exam (for example, Final Exam) so they appear in the matching TEST or EX column. Other assessment names count toward TOT. You can also add an optional subject comment.</p></section>
    <section class="panel"><div class="panel-head"><h3>Conduct marks</h3></div><form id="conductForm" class="grid-2">
      <label>Class<select id="conductClass">${allowedClasses.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>
      <label>Term<select id="conductTerm">${terms.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join("")}</select></label>
      <label>Student<select id="conductStudent"></select></label>
      <label>Discipline (0–100)<input id="conductDiscipline" type="number" min="0" max="100" value="80" required></label>
      <label>Responsibility (0–100)<input id="conductResponsibility" type="number" min="0" max="100" value="80" required></label>
      <label>Cooperation (0–100)<input id="conductCooperation" type="number" min="0" max="100" value="80" required></label>
      <label>Attendance (0–100)<input id="conductAttendance" type="number" min="0" max="100" value="80" required></label>
      <label>Teacher comment<input id="conductComment" maxlength="300" placeholder="Optional comment"></label>
      <div><button class="primary" type="submit">Save conduct marks</button></div>
    </form></section>`;
    async function fillStudents(classSelect,studentSelect){
      const classId=$(classSelect).value;if(!classId){$(studentSelect).innerHTML="";return}
      const {data,error}=await db.from("students").select("id,full_name,student_number").eq("class_id",classId).order("full_name");
      if(error)throw error;$(studentSelect).innerHTML=(data||[]).map(st=>`<option value="${st.id}">${esc(st.full_name)} (${esc(st.student_number||"no number")})</option>`).join("");
    }
    await fillStudents("markClass","markStudent");await fillStudents("conductClass","conductStudent");
    $("markClass").onchange=()=>fillStudents("markClass","markStudent").catch(fail);
    $("conductClass").onchange=()=>fillStudents("conductClass","conductStudent").catch(fail);
    $("createTerms")?.addEventListener("click",async()=>{try{for(let i=1;i<=3;i++){const name=`Term ${i}`;if(!terms.some(t=>t.name===name)){const {error}=await db.from("assessment_periods").insert({school_id:profile.school_id,name,academic_year:new Date().getFullYear().toString()});if(error)throw error}}toast("Three reporting terms are ready.");renderMarks()}catch(e){fail(e)}});
    $("markForm").onsubmit=async e=>{e.preventDefault();try{const score=Number($("markScore").value),max=Number($("markMax").value);if(max<=0||score<0||score>max)throw new Error("Score must be between zero and the maximum score.");const {error}=await db.from("marks").insert({school_id:profile.school_id,student_id:$("markStudent").value,class_id:$("markClass").value,subject_id:$("markSubject").value,period_id:$("markTerm").value,assessment_name:$("assessmentName").value.trim(),score,maximum_score:max,comment:$("markComment").value.trim()||null,entered_by:currentUser.id});if(error)throw error;toast("Mark saved successfully.");$("assessmentName").value="";$("markScore").value="";$("markComment").value=""}catch(err){fail(err)}};
    $("conductForm").onsubmit=async e=>{e.preventDefault();try{const values={};for(const k of ["Discipline","Responsibility","Cooperation","Attendance"]){const v=Number($("conduct"+k).value);if(v<0||v>100)throw new Error("Conduct marks must be from 0 to 100.");values[k.toLowerCase()]=v}const record={school_id:profile.school_id,student_id:$("conductStudent").value,class_id:$("conductClass").value,period_id:$("conductTerm").value,...values,teacher_comment:$("conductComment").value.trim(),entered_by:currentUser.id};const {error}=await db.from("student_conduct").upsert(record,{onConflict:"student_id,period_id"});if(error)throw error;toast("Conduct marks saved.")}catch(err){fail(err)}};
  }
  function gradeFor(value){if(value>=80)return "A";if(value>=70)return "B";if(value>=60)return "C";if(value>=50)return "D";return "E"}
  async function renderReports(){
    const terms=await loadTerms();
    pageContent.innerHTML=`<section class="panel"><div class="panel-head"><h3>Generate cumulative report cards</h3><span class="tag">PRINT READY</span></div><p class="upload-help">Term 1 reports show Term 1. Term 2 reports include Term 1 and Term 2. Term 3 reports include all three terms. Choose a class and reporting term, then generate the whole class.</p><form id="reportForm" class="inline-form"><label>Class<select id="reportClass">${classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label><label>Report term<select id="reportTerm">${terms.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join("")}</select></label><button class="primary" type="submit">Generate class reports</button></form><p class="tiny muted">Use School Settings to enter school contact details and the names printed in the signature area.</p></section><section class="panel"><h3>Grade explanation</h3><p class="upload-help">Default grading scale: A = 80–100 Excellent; B = 70–79 Very Good; C = 60–69 Good; D = 50–59 Satisfactory; E = below 50 Needs Improvement. Confirm these boundaries with your school before official use.</p></section>`;
    $("reportForm").onsubmit=async e=>{e.preventDefault();try{await generateReports($("reportClass").value,$("reportTerm").value)}catch(err){fail(err)}};
  }
  async function renderSettings(){
    if(!isDOS())return pageContent.innerHTML="<div class=\"empty\">Only the DOS can edit school report-card details.</div>";
    let settings={};const {data,error}=await db.from("school_settings").select("*").eq("school_id",profile.school_id).maybeSingle();if(error)throw error;if(data)settings=data;
    pageContent.innerHTML=`<section class="panel"><div class="panel-head"><h3>School report-card details</h3></div><form id="settingsForm" class="grid-2">
      <label>School name<input id="settingName" required value="${esc(settings.school_name||school?.name||"")}"></label>
      <label>School email<input id="settingEmail" type="email" value="${esc(settings.school_email||"")}"></label>
      <label>School phone number<input id="settingPhone" value="${esc(settings.school_phone||"")}"></label>
      <label>School sign / motto<input id="settingSign" value="${esc(settings.school_sign||"")}" placeholder="School motto or official sign text"></label>
      <label>Class teacher name<input id="settingClassTeacher" value="${esc(settings.class_teacher_name||"")}"></label>
      <label>Head teacher name<input id="settingHeadTeacher" value="${esc(settings.head_teacher_name||"")}"></label>
      <div><button class="primary" type="submit">Save school details</button></div>
    </form><p class="upload-help">These details are printed on report cards. Signatures and the stamp are printed as signing spaces for handwritten signing and stamping on paper.</p></section>`;
    $("settingsForm").onsubmit=async e=>{e.preventDefault();try{const row={school_id:profile.school_id,school_name:$("settingName").value.trim(),school_email:$("settingEmail").value.trim(),school_phone:$("settingPhone").value.trim(),school_sign:$("settingSign").value.trim(),class_teacher_name:$("settingClassTeacher").value.trim(),head_teacher_name:$("settingHeadTeacher").value.trim(),updated_at:new Date().toISOString()};const {error}=await db.from("school_settings").upsert(row,{onConflict:"school_id"});if(error)throw error;toast("School report details saved.")}catch(err){fail(err)}};
  }
  async function generateReports(classId,selectedTermId){
    const cls=classes.find(c=>c.id===classId);
    const terms=await loadTerms();
    const selected=terms.find(t=>t.id===selectedTermId);
    if(!cls||!selected)throw new Error("Choose a class and a valid term.");
    const termNumber=Number((selected.name.match(/([123])/)||[])[1]||1);
    const included=terms.filter(t=>{const n=Number((t.name.match(/([123])/)||[])[1]||99);return n<=termNumber}).sort((a,b)=>Number((a.name.match(/([123])/)||[])[1]||99)-Number((b.name.match(/([123])/)||[])[1]||99));
    if(!included.length)throw new Error("Create Term 1, Term 2 and Term 3 first in Marks.");
    const [stRes,subRes,markRes,conductRes,settingsRes]=await Promise.all([
      db.from("students").select("id,student_number,student_id,full_name,gender").eq("class_id",classId).order("full_name"),
      db.from("subjects").select("id,name,code").eq("school_id",profile.school_id).order("name"),
      db.from("marks").select("student_id,subject_id,period_id,assessment_name,score,maximum_score,comment").eq("class_id",classId).in("period_id",included.map(t=>t.id)),
      db.from("student_conduct").select("student_id,period_id,discipline,responsibility,cooperation,attendance,teacher_comment").eq("class_id",classId).in("period_id",included.map(t=>t.id)),
      db.from("school_settings").select("*").eq("school_id",profile.school_id).maybeSingle()
    ]);
    for(const r of [stRes,subRes,markRes,conductRes,settingsRes])if(r.error)throw r.error;
    const students=stRes.data||[],subs=subRes.data||[],marks=markRes.data||[],conduct=conductRes.data||[],settings=settingsRes.data||{};
    if(!students.length)throw new Error("This class has no students yet.");
    if(!subs.length)throw new Error("Add subjects before generating report cards.");

    // Match the school's paper sample: TEST, EXAM, TOTAL, RANK and COMMENT for each term.
    const isExam=m=>/exam|\bex\b|final/i.test(m.assessment_name||"");
    const isTest=m=>/test|quiz|coursework|assignment|continuous/i.test(m.assessment_name||"");
    const termSubjectStats={};
    for(const term of included){
      termSubjectStats[term.id]={};
      for(const sub of subs){
        const perStudent=students.map(st=>{
          const rows=marks.filter(m=>m.student_id===st.id&&m.subject_id===sub.id&&m.period_id===term.id);
          const testRows=rows.filter(isTest),examRows=rows.filter(isExam);
          const otherRows=rows.filter(m=>!isTest(m)&&!isExam(m));
          const sum=(arr,key)=>arr.reduce((a,m)=>a+Number(m[key]||0),0);
          const test=testRows.length?{score:sum(testRows,"score"),max:sum(testRows,"maximum_score")}:null;
          const exam=examRows.length?{score:sum(examRows,"score"),max:sum(examRows,"maximum_score")}:null;
          const total={score:sum(rows,"score"),max:sum(rows,"maximum_score")};
          return {studentId:st.id,test,exam,total,otherCount:otherRows.length,comment:""};
        });
        const ranked=perStudent.filter(x=>x.total.max>0).sort((a,b)=>(b.total.score/b.total.max)-(a.total.score/a.total.max));
        ranked.forEach((x,i)=>{x.rank=i+1});
        perStudent.forEach(x=>{if(!x.rank)x.rank=null});
        termSubjectStats[term.id][sub.id]=perStudent;
      }
    }
    const reports=students.map(st=>{
      const subjectRows=subs.map(sub=>({subject:sub,terms:included.map(term=>{
        const row=termSubjectStats[term.id][sub.id].find(x=>x.studentId===st.id);
        const ownMarks=marks.filter(m=>m.student_id===st.id&&m.subject_id===sub.id&&m.period_id===term.id);
        const comments=ownMarks.map(m=>m.comment).filter(Boolean);
        return {...row,comment:comments.join("; ")};
      })}));
      const termTotals=included.map(term=>{
        const rows=subs.map(sub=>termSubjectStats[term.id][sub.id].find(x=>x.studentId===st.id)).filter(Boolean);
        const earned=rows.reduce((a,x)=>a+x.total.score,0),maximum=rows.reduce((a,x)=>a+x.total.max,0);
        const percentage=maximum?earned/maximum*100:null;
        const rankRows=students.map(other=>{
          let e=0,mx=0;
          for(const sub of subs){const x=termSubjectStats[term.id][sub.id].find(z=>z.studentId===other.id);if(x){e+=x.total.score;mx+=x.total.max}}
          return {id:other.id,percentage:mx?e/mx*100:null};
        }).filter(x=>x.percentage!==null).sort((a,b)=>b.percentage-a.percentage);
        return {term,earned,maximum,percentage,rank:rankRows.findIndex(x=>x.id===st.id)+1};
      });
      const conductRows=included.map(term=>({term,row:conduct.find(x=>x.student_id===st.id&&x.period_id===term.id)}));
      const cumulativeEarned=termTotals.reduce((a,x)=>a+x.earned,0);
      const cumulativeMaximum=termTotals.reduce((a,x)=>a+x.maximum,0);
      const avg=cumulativeMaximum?cumulativeEarned/cumulativeMaximum*100:null;
      return {student:st,subjectRows,termTotals,conductRows,average:avg,cumulativeEarned,cumulativeMaximum,overallRank:null};
    });

    const overallRanking=[...reports].filter(r=>r.average!==null).sort((a,b)=>b.average-a.average);
    overallRanking.forEach((r,i)=>{r.overallRank=i+1});
    const title=`${selected.name.toUpperCase()} REPORT`;
    const pageOrientation=included.length>=3?"landscape":"portrait";
    const reportCss=`
      @page{size:A4 ${pageOrientation};margin:9mm}
      *{box-sizing:border-box}
      body{font:9px Arial,Helvetica,sans-serif;color:#111;margin:0;background:#fff}
      .report{page-break-after:always;min-height:${included.length>=3?"190":"279"}mm;position:relative;padding:0 1mm 2mm}
      .report:last-child{page-break-after:auto}
      .topline{display:flex;justify-content:space-between;border-bottom:1px solid #333;padding:3px 0 5px;margin-bottom:5px;font-size:9px}
      .school-head{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0 8px;min-height:52px}
      .school-head h2{font-size:15px;margin:0 0 3px;text-transform:uppercase}
      .school-head p{margin:2px 0;font-size:9px}
      .school-sign{text-align:right;font-weight:bold;padding-top:3px}
      .school-sign .sign-line{display:block;margin-top:17px;border-top:1px solid #555;width:70%;margin-left:auto;padding-top:3px;font-weight:normal}
      .report-title{text-align:center;font-size:13px;font-weight:bold;text-transform:uppercase;margin:4px 0 2px}
      .term-title{text-align:center;font-size:10px;font-weight:bold;margin:0 0 7px}
      .student-meta{display:grid;grid-template-columns:1fr 1fr;border:1px solid #555;margin:5px 0 7px}
      .student-meta div{padding:4px 6px;border-bottom:1px solid #aaa}
      .student-meta b{display:inline-block;min-width:78px}
      .academic{width:100%;border-collapse:collapse;table-layout:fixed;margin:4px 0 6px;font-size:8px}
      .academic th,.academic td{border:1px solid #555;padding:4px 2px;text-align:center;overflow-wrap:anywhere}
      .academic th{font-weight:bold;background:#f1f1f1}
      .academic .subject{text-align:left;width:19%;font-weight:bold;padding-left:5px}
      .academic .small{width:5.2%}.academic .total{width:6%}.academic .rank{width:5%}.academic .comment{width:10%;}
      .academic .term-group{background:#e7e7e7;font-size:8px}
      .academic tfoot td{font-weight:bold;background:#f5f5f5}
      .result-strip{display:flex;justify-content:space-between;gap:8px;border:1px solid #555;padding:5px 7px;margin:5px 0 8px;font-weight:bold;font-size:9px}
      .conduct-title{font-weight:bold;margin:8px 0 3px;font-size:9px}
      .conduct{width:100%;border-collapse:collapse;font-size:8px;margin-bottom:6px}
      .conduct th,.conduct td{border:1px solid #555;padding:4px;text-align:center}
      .conduct th:first-child,.conduct td:first-child{text-align:left}
      .conduct th{background:#f1f1f1}
      .lower{display:grid;grid-template-columns:1.2fr 1fr;gap:8px;margin-top:8px}
      .observations{border:1px solid #555;min-height:66px;padding:5px}
      .observations b{display:block;text-align:center;margin-bottom:6px}
      .signatures{border:1px solid #555}
      .sig{min-height:34px;padding:5px 7px;border-bottom:1px solid #777}
      .sig:last-child{border-bottom:0}
      .sig span{display:block;border-bottom:1px solid #999;height:14px;margin-top:4px}
      .grade-explain{border:1px solid #555;padding:5px;margin-top:7px;font-size:8px;line-height:1.5}
      .stamp{display:inline-block;border:1px dashed #777;padding:9px 16px;margin:5px 0 0 10px;color:#666;font-weight:bold;min-width:90px;text-align:center}
      .foot{position:absolute;bottom:0;left:0;right:0;text-align:center;font-size:7px;color:#555}
      @media screen{body{background:#ddd;padding:14px}.report{background:#fff;max-width:${included.length>=3?"297":"210"}mm;margin:0 auto 15px;padding:8mm;min-height:${included.length>=3?"210":"297"}mm;box-shadow:0 1px 8px #0002}}
      @media print{body{background:#fff}.report{padding:0;min-height:${included.length>=3?"190":"279"}mm}.report:last-child{page-break-after:auto}}
    `;
    const html=`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)} — ${esc(cls.name)}</title><style>${reportCss}</style></head><body>${reports.map(rep=>{
      const st=rep.student;
      const headerCells=included.map(t=>`<th class="term-group" colspan="5">${esc(t.name.toUpperCase())}</th>`).join("");
      const subHeaders=included.map(()=>`<th class="small">TEST</th><th class="small">EX</th><th class="total">TOT</th><th class="rank">RANK</th><th class="comment">COMMENT</th>`).join("");
      const bodyRows=rep.subjectRows.map(row=>`<tr><td class="subject">${esc(row.subject.name)}</td>${row.terms.map(v=>`<td>${v.test?`${Number(v.test.score).toFixed(0)}/${Number(v.test.max).toFixed(0)}`:"—"}</td><td>${v.exam?`${Number(v.exam.score).toFixed(0)}/${Number(v.exam.max).toFixed(0)}`:"—"}</td><td>${v.total.max?`${Number(v.total.score).toFixed(0)}/${Number(v.total.max).toFixed(0)}`:"—"}</td><td>${v.rank||"—"}</td><td>${esc(v.comment||"")}</td>`).join("")}</tr>`).join("");
      const totalsRow=included.map(term=>{const t=rep.termTotals.find(x=>x.term.id===term.id);return `<td>—</td><td>—</td><td>${t.maximum?`${t.earned.toFixed(0)}/${t.maximum.toFixed(0)}`:"—"}</td><td>${t.rank||"—"}</td><td></td>`}).join("");
      const conductRows=["discipline","responsibility","cooperation","attendance"].map(key=>`<tr><td>${key[0].toUpperCase()+key.slice(1)}</td>${rep.conductRows.map(x=>`<td>${x.row&&x.row[key]!=null?Number(x.row[key]).toFixed(0):"—"}</td>`).join("")}</tr>`).join("");
      return `<article class="report">
        <div class="topline"><span>STUDENT REPORT CARD</span><span>Academic year: ${esc(cls.academic_year||"________")}</span></div>
        <div class="school-head"><div><h2>${esc(settings.school_name||school?.name||"SCHOOL NAME")}</h2><p>${esc(settings.school_email||"School email: __________________")}</p><p>Phone: ${esc(settings.school_phone||"__________________")}</p><p><b>Class:</b> ${esc(cls.name)}</p></div><div class="school-sign">${esc(settings.school_sign||"SCHOOL SIGN")}<span class="sign-line">Official school sign</span></div></div>
        <div class="report-title">STUDENT ACADEMIC REPORT</div><div class="term-title">${esc(title)}</div>
        <div class="student-meta"><div><b>Student name:</b> ${esc(st.full_name)}</div><div><b>Student ID:</b> ${esc(st.student_id||"—")}</div><div><b>Student No.:</b> ${esc(st.student_number||"—")}</div><div><b>Number of students:</b> ${students.length}</div></div>
        <table class="academic"><thead><tr><th class="subject" rowspan="2">SUBJECTS</th>${headerCells}</tr><tr>${subHeaders}</tr></thead><tbody>${bodyRows}</tbody><tfoot><tr><td class="subject">TOTAL</td>${totalsRow}</tr></tfoot></table>
        <div class="result-strip"><span>Average: ${rep.average===null?"—":rep.average.toFixed(1)+"%"}</span><span>Overall rank: ${rep.overallRank||"—"}</span><span>Conduct: ${rep.conductRows.length?"Recorded by term":"—"}</span></div>
        <div class="conduct-title">CONDUCT</div><table class="conduct"><thead><tr><th>CONDUCT CATEGORY</th>${included.map(t=>`<th>${esc(t.name.toUpperCase())}</th>`).join("")}</tr></thead><tbody>${conductRows}<tr><td>Teacher comment</td>${rep.conductRows.map(x=>`<td>${esc(x.row?.teacher_comment||"—")}</td>`).join("")}</tr></tbody></table>
        <div class="grade-explain"><b>GRADE EXPLANATION</b><br>A: 80–100 Excellent &nbsp; | &nbsp; B: 70–79 Very Good &nbsp; | &nbsp; C: 60–69 Good &nbsp; | &nbsp; D: 50–59 Satisfactory &nbsp; | &nbsp; E: Below 50 Needs Improvement</div>
        <div class="lower"><div class="observations"><b>OBSERVATIONS</b></div><div class="signatures"><div class="sig">Teacher Signature: ${esc(settings.class_teacher_name||"")}<span></span></div><div class="sig">Parent Signature<span></span></div><div class="sig">Headteacher Signature: ${esc(settings.head_teacher_name||"")}<span></span></div></div></div>
        <div class="stamp">SCHOOL STAMP</div><div class="foot">J-SPARK Report Maker • Check all marks and school grading rules before signing</div>
      </article>`;
    }).join("")}<script>window.onload=()=>setTimeout(()=>window.print(),500);</script></body></html>`;
    const w=window.open("","_blank");
    if(!w)throw new Error("Your browser blocked the report window. Allow pop-ups for this site and try again.");
    w.document.open();w.document.write(html);w.document.close();
    toast(`${reports.length} report cards prepared in the sample-school format. Choose a printer or Save as PDF.`);
  }
  $("loginForm").addEventListener("submit",async e=>{e.preventDefault();if(!configured)return toast("Add your Supabase URL and anon key in config.js first.");try{const {data,error}=await db.auth.signInWithPassword({email:$("loginEmail").value.trim(),password:$("loginPassword").value});if(error)throw error;currentUser=data.user;await loadProfile();showApp();setPage("overview")}catch(err){fail(err)}});
  $("logoutBtn").onclick=async()=>{await db.auth.signOut();currentUser=null;profile=null;school=null;showAuth()};
  document.querySelectorAll(".nav-link[data-page]").forEach(b=>b.addEventListener("click",()=>setPage(b.dataset.page)));
  async function start(){
    if(!configured){$("setupNotice").classList.remove("hidden");return}
    db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
    const {data:{session}}=await db.auth.getSession();
    if(session){currentUser=session.user;try{await loadProfile();showApp();setPage("overview")}catch(e){fail(e);showAuth()}}
    db.auth.onAuthStateChange(async(_event,session)=>{if(!session){currentUser=null;profile=null;school=null;showAuth()}});
  }
  start();
})();
