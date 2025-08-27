let generatorType = 'course';
let currentTimetableData = null;

function loadSavedSubjects() {}

function initializeGenerator(type) {
  if (!requireAuth()) return;
  generatorType = type;
  setupGeneratorForm();
  loadSavedSubjects();
  setupBreakToggle();
  addInitialSubject();
}

function setupGeneratorForm() {
  const formId = generatorType === 'course' ? 'courseForm' : 'classForm';
  const form = document.getElementById(formId);
  if (form) {
    form.addEventListener('submit', handleTimetableGeneration);
  }
}

function setupBreakToggle() {
  const breakEnabled = document.getElementById('breakEnabled');
  const breakOptions = document.getElementById('breakOptions');
  if (breakEnabled && breakOptions) {
    breakEnabled.addEventListener('change', function () {
      breakOptions.style.display = this.checked ? 'block' : 'none';
    });
    breakOptions.style.display = breakEnabled.checked ? 'block' : 'none';
  }
}

function addSubject() {
  const container = document.getElementById('subjectsList');
  if (!container) return;
  const subjectCount = container.children.length;
  const subjectDiv = document.createElement('div');
  subjectDiv.className = 'subject-item mb-3 p-3 border rounded animate-slide-up';
  subjectDiv.innerHTML = `
<div class="d-flex justify-content-between align-items-center mb-2">
  <h6 class="mb-0">Subject ${subjectCount + 1}</h6>
  <button type="button" class="btn btn-outline-danger btn-sm" onclick="removeSubject(this)">
    <i class="fas fa-trash"></i>
  </button>
</div>
<div class="row g-2">
  <div class="col-md-6">
    <label class="form-label">Subject Code</label>
    <input type="text" class="form-control subject-code" placeholder="e.g., CS101" required>
  </div>
  <div class="col-md-6">
    <label class="form-label">Subject Name</label>
    <input type="text" class="form-control subject-name" placeholder="e.g., Data Structures" required>
  </div>
</div>
<div class="mt-2">
  <label class="form-label">Teachers</label>
  <div class="teachers-list">
    <div class="input-group mb-2">
      <input type="text" class="form-control teacher-input" placeholder="Teacher Name" required>
      <button type="button" class="btn btn-outline-danger" onclick="removeTeacher(this)">
        <i class="fas fa-trash"></i>
      </button>
    </div>
  </div>
  <button type="button" class="btn btn-outline-primary btn-sm" onclick="addTeacherToSubject(this)">
    <i class="fas fa-plus me-1"></i>Add Teacher
  </button>
</div>
<div class="row g-2 mt-2">
  <div class="col-md-12">
    <label class="form-label">Priority</label>
    <select class="form-select subject-priority">
      <option value="normal" selected>Normal</option>
      <option value="high">High</option>
      <option value="low">Low</option>
    </select>
  </div>
</div>
<div class="mt-3">
  <div class="form-check form-switch">
    <input class="form-check-input lab-checkbox" type="checkbox" onchange="toggleLabOptions(this)">
    <label class="form-check-label">Lab Subject</label>
  </div>
  <div class="lab-options mt-2" style="display: none;">
    <label class="form-label">Lab Duration</label>
    <select class="form-select lab-duration">
      <option value="regular" selected>Regular Duration</option>
      <option value="double">Double Duration (2 consecutive periods)</option>
    </select>
  </div>
</div>
  `;
  container.appendChild(subjectDiv);
}

function addInitialSubject() {
  const container = document.getElementById('subjectsList');
  if (container && container.children.length === 0) {
    addSubject();
  }
}

function removeSubject(button) {
  const subjectDiv = button.closest('.subject-item');
  subjectDiv.remove();
  updateSubjectNumbers();
}

function updateSubjectNumbers() {
  const subjects = document.querySelectorAll('.subject-item h6');
  subjects.forEach((header, index) => {
    header.textContent = `Subject ${index + 1}`;
  });
}

function addTeacherToSubject(button) {
  const teachersList = button.previousElementSibling;
  const newTeacher = document.createElement('div');
  newTeacher.className = 'input-group mb-2';
  newTeacher.innerHTML = `
    <input type="text" class="form-control teacher-input" placeholder="Teacher Name" required>
    <button type="button" class="btn btn-outline-danger" onclick="removeTeacher(this)">
      <i class="fas fa-trash"></i>
    </button>
  `;
  teachersList.appendChild(newTeacher);
}

function removeTeacher(button) {
  const teacherDiv = button.closest('.input-group');
  const teachersList = teacherDiv.parentNode;
  if (teachersList.children.length <= 1) {
    showToast('At least one teacher is required for each subject');
    return;
  }
  teacherDiv.remove();
}

function toggleLabOptions(checkbox) {
  const labOptions = checkbox.closest('.subject-item').querySelector('.lab-options');
  labOptions.style.display = checkbox.checked ? 'block' : 'none';
}

function getPeriodsWithBreaks(lectureCount, breakEnabled) {
  return breakEnabled ? lectureCount + 1 : lectureCount;
}

function showToast(message) {
  alert(message);
}

function setLoadingState(button, loading) {
  if (loading) {
    button.disabled = true;
    button.textContent = 'Generating...';
  } else {
    button.disabled = false;
    button.textContent = 'Generate Timetable';
  }
}

function requireAuth() {
  return true;
}

function validateForm(form) {
  return form.checkValidity();
}

function handleTimetableGeneration(event) {
  event.preventDefault();
  const form = event.target;
  if (!validateForm(form)) return;
  const submitButton = form.querySelector('button[type="submit"]');
  setLoadingState(submitButton, true);

  try {
    const formData = collectFormData();
    if (!formData) {
      setLoadingState(submitButton, false);
      return;
    }

    let insufficientTeachersSubjects = formData.subjects.filter(subject => 
      subject.teachers.length < 1
    ).map(subject => subject.name);

    if (insufficientTeachersSubjects.length > 0) {
      alert("Please add at least one teacher for: " + insufficientTeachersSubjects.join(", "));
      setLoadingState(submitButton, false);
      return;
    }

    if (formData.numberOfSections && formData.numberOfSections > 1) {
      const sectionTimetables = generateMultipleSectionTimetables(formData);
      if (sectionTimetables) {
        displayMultipleSectionTimetables(sectionTimetables);
        showToast(`Timetables generated successfully for ${formData.numberOfSections} sections!`);
      } else {
        alert("Unable to generate timetables due to constraints");
      }
    } else {
      const timetable = generateSingleSectionTimetable(formData);
      if (timetable) {
        displayTimetable(timetable);
        showToast('Timetable generated successfully!');
      } else {
        alert("Unable to generate timetable");
      }
    }
  } catch (error) {
    console.error('Timetable generation error:', error);
    showToast('An error occurred while generating the timetable.');
  } finally {
    setLoadingState(submitButton, false);
  }
}

function collectFormData() {
  function safeValue(id, defaultValue = '') {
    const element = document.getElementById(id);
    return element ? element.value.trim() : defaultValue;
  }
  
  function safeInt(id, defaultValue = 0) {
    const element = document.getElementById(id);
    return element ? parseInt(element.value, 10) : defaultValue;
  }
  
  function safeCheck(id, defaultValue = false) {
    const element = document.getElementById(id);
    return element ? element.checked : defaultValue;
  }

  const courseName = safeValue('courseName');
  const className = safeValue('className');
  const sectionName = safeValue('sectionName');
  const numberOfSections = safeInt('numberOfSections', 1);
  const workingDays = safeInt('workingDays', 5);
  const maxLecturePeriods = safeInt('maxHoursPerDay', 6);
  const freeLectures = safeInt('freeLectures', 0);
  const breakEnabled = safeCheck('breakEnabled');
  const breakStart = breakEnabled ? safeInt('breakStart') : null;
  const breakDurationMinutes = breakEnabled ? safeInt('breakDuration', 30) : 0;
  const startTime = safeValue('startTime', '09:00');
  const lectureDuration = safeInt('lectureDuration', 50);

  const subjects = [];
  const subjectItems = document.querySelectorAll('.subject-item');
  
  if (subjectItems.length === 0) {
    showToast('Please add at least one subject');
    return null;
  }

  for (const item of subjectItems) {
    const subjectCode = item.querySelector('.subject-code').value.trim();
    const subjectName = item.querySelector('.subject-name').value.trim();
    const priority = item.querySelector('.subject-priority').value;
    const isLab = item.querySelector('.lab-checkbox').checked;
    const labDuration = isLab ? item.querySelector('.lab-duration').value : 'regular';
    const teacherInputs = item.querySelectorAll('.teacher-input');
    const teachers = [];

    for (const input of teacherInputs) {
      const teacher = input.value.trim();
      if (teacher) teachers.push(teacher);
    }

    if (!subjectCode || !subjectName || teachers.length === 0) {
      showToast('Please fill in all subject details including at least one teacher');
      return null;
    }

    subjects.push({
      code: subjectCode,
      name: subjectName,
      teachers,
      priority,
      isLab,
      labDuration
    });
  }

  return {
    courseName,
    className: sectionName ? `${className} - ${sectionName}` : className,
    numberOfSections,
    workingDays,
    maxLecturePeriods,
    freeLectures,
    breakEnabled,
    breakStart: breakStart !== null ? breakStart - 1 : null,
    breakDurationMinutes,
    startTime,
    lectureDuration,
    periodsPerDay: getPeriodsWithBreaks(maxLecturePeriods, breakEnabled),
    subjects
  };
}

function generateMultipleSectionTimetables(data) {
  const globalSchedule = {};
  const sections = [];
  let hasWarning = false;
  
  const fixedLectureDistribution = createFixedLectureDistribution(data);

  for (let sectionNum = 1; sectionNum <= data.numberOfSections; sectionNum++) {
    const sectionData = {
      ...data,
      className: `${data.className} - Section ${sectionNum}`,
      sectionNumber: sectionNum
    };

    const timetable = generateTimetableWithFixedDistribution(sectionData, globalSchedule, sectionNum, fixedLectureDistribution);
    if (timetable.hasEmptySlots && data.freeLectures === 0) {
      hasWarning = true;
    }
    sections.push(timetable);
  }

  if (hasWarning) {
    setTimeout(() => {
      alert("Due to lack of teachers or scheduling constraints, some periods could not be filled properly. Timetable generated with available resources.");
    }, 500);
  }

  return { ...data, sections };
}

function createFixedLectureDistribution(data) {
  const totalSlots = data.workingDays * data.maxLecturePeriods;
  const freeLectureSlots = data.freeLectures;
  const availableSlots = totalSlots - freeLectureSlots;
  
  const distribution = {};
  
  let totalPriorityWeight = 0;
  data.subjects.forEach(subject => {
    if (subject.priority === 'high') totalPriorityWeight += 1.5;
    else if (subject.priority === 'low') totalPriorityWeight += 0.7;
    else totalPriorityWeight += 1.0;
  });
  
  let allocatedSlots = 0;
  
  data.subjects.forEach(subject => {
    let priorityWeight;
    if (subject.priority === 'high') priorityWeight = 1.5;
    else if (subject.priority === 'low') priorityWeight = 0.7;
    else priorityWeight = 1.0;
    
    let baseAllocation = Math.floor((availableSlots * priorityWeight) / totalPriorityWeight);
    
    if (subject.isLab && subject.labDuration === 'double') {
      baseAllocation = Math.max(2, Math.floor(baseAllocation / 2) * 2);
    } else {
      baseAllocation = Math.max(1, baseAllocation);
    }
    
    distribution[subject.name] = {
      total: baseAllocation,
      subject: subject
    };
    allocatedSlots += baseAllocation;
  });
  
  let remainingSlots = availableSlots - allocatedSlots;
  
  while (remainingSlots > 0) {
    for (const subject of data.subjects) {
      if (remainingSlots <= 0) break;
      
      if (subject.isLab && subject.labDuration === 'double') {
        if (remainingSlots >= 2) {
          distribution[subject.name].total += 2;
          remainingSlots -= 2;
        }
      } else {
        distribution[subject.name].total += 1;
        remainingSlots -= 1;
      }
    }
  }
  
  distribution._freeLectures = freeLectureSlots;
  return distribution;
}

function generateSingleSectionTimetable(data) {
  const fixedLectureDistribution = createFixedLectureDistribution(data);
  return generateTimetableWithFixedDistribution(data, {}, 1, fixedLectureDistribution);
}

function generateTimetableWithFixedDistribution(data, globalSchedule, sectionNumber, lectureDistribution) {
  const { workingDays, periodsPerDay, breakEnabled, breakStart } = data;
  
  const grid = Array.from({ length: periodsPerDay }, () =>
    Array.from({ length: workingDays }, () => ({ 
      subject: null, 
      teacher: null, 
      subjectCode: null, 
      isBreak: false 
    }))
  );

  if (breakEnabled && breakStart !== null) {
    for (let day = 0; day < workingDays; day++) {
      grid[breakStart][day] = {
        subject: 'BREAK',
        teacher: '',
        subjectCode: '',
        isBreak: true
      };
    }
  }
  
  const exactLectureList = [];
  
  for (const subjectName in lectureDistribution) {
    if (subjectName === '_freeLectures') continue;
    
    const lectureInfo = lectureDistribution[subjectName];
    const subject = lectureInfo.subject;
    const totalLectures = lectureInfo.total;
    
    if (subject.isLab && subject.labDuration === 'double') {
      const doubleSessions = Math.floor(totalLectures / 2);
      for (let i = 0; i < doubleSessions; i++) {
        exactLectureList.push({
          subject: subject,
          teacher: subject.teachers[i % subject.teachers.length],
          isDoubleLab: true,
          sessionType: 'double-lab',
          id: `${subject.name}_double_${i}`
        });
      }
    } else {
      for (let i = 0; i < totalLectures; i++) {
        exactLectureList.push({
          subject: subject,
          teacher: subject.teachers[i % subject.teachers.length],
          isDoubleLab: false,
          sessionType: subject.isLab ? 'single-lab' : 'theory',
          id: `${subject.name}_${i}`
        });
      }
    }
  }
  
  const freeLectures = lectureDistribution._freeLectures || 0;
  for (let i = 0; i < freeLectures; i++) {
    exactLectureList.push({
      subject: null,
      teacher: null,
      isFree: true,
      sessionType: 'free',
      id: `free_${i}`
    });
  }

  function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  let remainingLectures = shuffleArray(exactLectureList);
  
  function getShiftedPeriod(basePeriod) {
    return (basePeriod + (sectionNumber - 1)) % periodsPerDay;
  }

  let hasEmptySlots = false;
  let maxRetries = remainingLectures.length * 2;
  let retryCount = 0;

  for (let day = 0; day < workingDays && remainingLectures.length > 0; day++) {
    let lastSubjectName = null;
    
    for (let basePeriod = 0; basePeriod < periodsPerDay && remainingLectures.length > 0; basePeriod++) {
      const period = getShiftedPeriod(basePeriod);
      
      if (breakEnabled && period === breakStart) continue;
      if (grid[period][day].subject !== null) continue;
      
      let placed = false;
      let attemptCount = 0;
      const maxAttempts = remainingLectures.length;
      
      for (let i = 0; i < maxAttempts && !placed && remainingLectures.length > 0; i++) {
        const lectureIndex = i % remainingLectures.length;
        const lecture = remainingLectures[lectureIndex];
        
        if (lecture.isFree) {
          grid[period][day] = {
            subject: '',
            subjectCode: '',
            teacher: '',
            isBreak: false
          };
          remainingLectures.splice(lectureIndex, 1);
          lastSubjectName = null;
          placed = true;
          continue;
        }
        
        if (lecture.subject.name === lastSubjectName) {
          continue;
        }
        
        const teacherKey = `${lecture.teacher}_${day}_${period}`;
        
        if (globalSchedule[teacherKey]) {
          continue;
        }
        
        if (lecture.isDoubleLab) {
          if (period + 1 < periodsPerDay && 
              (!breakEnabled || (breakStart !== period && breakStart !== (period + 1))) &&
              !grid[period + 1][day].subject &&
              !globalSchedule[`${lecture.teacher}_${day}_${period + 1}`]) {
            
            grid[period][day] = {
              subject: lecture.subject.name,
              subjectCode: lecture.subject.code,
              teacher: lecture.teacher,
              isBreak: false,
              isLab: true,
              labPart: 1,
              labDuration: 'double'
            };
            
            grid[period + 1][day] = {
              subject: lecture.subject.name,
              subjectCode: lecture.subject.code,
              teacher: lecture.teacher,
              isBreak: false,
              isLab: true,
              labPart: 2,
              labDuration: 'double'
            };
            
            globalSchedule[teacherKey] = sectionNumber;
            globalSchedule[`${lecture.teacher}_${day}_${period + 1}`] = sectionNumber;
            
            lastSubjectName = lecture.subject.name;
            remainingLectures.splice(lectureIndex, 1);
            placed = true;
          }
        } else {
          grid[period][day] = {
            subject: lecture.subject.name,
            subjectCode: lecture.subject.code,
            teacher: lecture.teacher,
            isBreak: false,
            isLab: lecture.subject.isLab,
            labPart: lecture.subject.isLab ? 1 : undefined,
            labDuration: lecture.subject.isLab ? 'regular' : undefined
          };
          
          globalSchedule[teacherKey] = sectionNumber;
          lastSubjectName = lecture.subject.name;
          remainingLectures.splice(lectureIndex, 1);
          placed = true;
        }
      }
      
      if (!placed && remainingLectures.length > 0) {
        retryCount++;
        if (retryCount > maxRetries) {
          hasEmptySlots = true;
          break;
        }
      }
    }
    
    if (retryCount > maxRetries) break;
  }

  if (remainingLectures.length > 0) {
    hasEmptySlots = true;
  }

  return {
    ...data,
    timetableGrid: grid,
    hasEmptySlots: hasEmptySlots
  };
}

function displayMultipleSectionTimetables(sectionTimetables) {
  const container = document.getElementById('timetableContainer');
  const exportButtons = document.getElementById('exportButtons');
  
  if (exportButtons) {
    exportButtons.style.display = 'block';
  }
  
  let html = '<div class="multiple-sections-container">';
  sectionTimetables.sections.forEach((section, index) => {
    html += `
      <div class="section-timetable mb-4">
        <h4 class="section-title mb-3">
          <i class="fas fa-users me-2"></i>${section.className}
        </h4>
        ${generateTimetableHTML(section)}
      </div>
    `;
    if (index < sectionTimetables.sections.length - 1) {
      html += '<hr class="section-divider">';
    }
  });
  html += '</div>';
  
  container.innerHTML = html;
  currentTimetableData = sectionTimetables;
}

function displayTimetable(timetableData) {
  const container = document.getElementById('timetableContainer');
  const exportButtons = document.getElementById('exportButtons');
  
  if (!container) return;
  
  currentTimetableData = timetableData;
  container.innerHTML = generateTimetableHTML(timetableData);
  
  if (exportButtons) {
    exportButtons.style.display = 'block';
  }
}

function generateTimetableHTML(timetable) {
  const { timetableGrid, workingDays, startTime, lectureDuration, breakEnabled, breakStart, breakDurationMinutes, periodsPerDay } = timetable;
  const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  
  let html = '<div class="table-responsive">';
  html += '<table class="table table-bordered timetable-table">';
  html += '<thead><tr>';
  html += '<th class="day-time-header">DAY \\ TIME</th>';

  let currentMinutes = parseInt(startTime.split(':')[0]) * 60 + parseInt(startTime.split(':')[1]);
  
  for (let period = 0; period < periodsPerDay; period++) {
    if (breakEnabled && breakStart === period) {
      const breakStartTime = formatTime(currentMinutes);
      const breakEndTime = formatTime(currentMinutes + breakDurationMinutes);
      html += `<th class="break-header">BREAK<br><small>(${breakStartTime}-${breakEndTime})</small></th>`;
      currentMinutes += breakDurationMinutes;
      continue;
    }
    
    const periodStartTime = formatTime(currentMinutes);
    const periodEndTime = formatTime(currentMinutes + lectureDuration);
    html += `<th class="time-header">${periodStartTime}-${periodEndTime}</th>`;
    currentMinutes += lectureDuration;
  }
  
  html += '</tr></thead><tbody>';
  
  for (let day = 0; day < workingDays; day++) {
    html += '<tr>';
    html += `<td class="day-cell"><strong>${days[day]}</strong></td>`;
    
    for (let period = 0; period < periodsPerDay; period++) {
      if (breakEnabled && breakStart === period) {
        html += '<td class="break-cell"><strong>BREAK</strong></td>';
        continue;
      }
      
      const cell = timetableGrid[period][day];
      let cellClass = 'subject-cell';
      let cellContent = '';
      
      if (!cell.subject || cell.subject === '') {
        cellContent = '<span class="text-muted">Free</span>';
        cellClass += ' empty-cell';
      } else if (cell.subject === 'BREAK') {
        cellContent = '<strong>BREAK</strong>';
        cellClass += ' break-cell';
      } else {
        if (cell.isLab) {
          cellClass += ' lab-cell';
          if (cell.labPart === 1) {
            cellContent = `<strong>${cell.subjectCode}</strong><br>${cell.subject}<br><small>Lab - ${getShortName(cell.teacher)}</small>`;
          } else {
            cellContent = `<strong>${cell.subjectCode}</strong><br>${cell.subject}<br><small>Lab (Cont.) - ${getShortName(cell.teacher)}</small>`;
          }
        } else {
          cellContent = `<strong>${cell.subjectCode}</strong><br>${cell.subject}<br><small>${getShortName(cell.teacher)}</small>`;
        }
      }
      
      html += `<td class="${cellClass}">${cellContent}</td>`;
    }
    html += '</tr>';
  }
  
  html += '</tbody></table></div>';
  return html;
}

function formatTime(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

function getShortName(fullName) {
  if (!fullName) return '';
  const words = fullName.trim().split(' ').filter(word => word.length > 0);
  if (words.length === 1) {
    return words[0].substring(0, 8);
  }
  return words.map(word => word.charAt(0).toUpperCase()).join('.');
}

function exportTimetable(format) {
  if (!currentTimetableData) {
    showToast('No timetable to export');
    return;
  }

  if (format.toLowerCase() === 'pdf') {
    generatePDF();
  } else if (format.toLowerCase() === 'excel') {
    generateExcel();
  } else if (format.toLowerCase() === 'csv') {
    generateCSV();
  } else {
    alert(`Export to ${format.toUpperCase()} format not supported yet`);
  }
}

function generatePDF() {
  try {
    const { jsPDF } = window.jspdf;
    if (!jsPDF) {
      alert('PDF library not loaded. Please refresh the page and try again.');
      return;
    }

    const doc = new jsPDF('landscape');
    let yPosition = 20;

    if (currentTimetableData.sections) {
      currentTimetableData.sections.forEach((section, sectionIndex) => {
        if (sectionIndex > 0) {
          doc.addPage('landscape');
          yPosition = 20;
        }

        doc.setFontSize(16);
        doc.text(section.className, 20, yPosition);
        yPosition += 15;

        const tableData = generateTableDataForPDF(section);
        doc.autoTable({
          head: tableData.headers,
          body: tableData.rows,
          startY: yPosition,
          styles: {
            fontSize: 8,
            cellPadding: 2,
          },
          headStyles: {
            fillColor: [41, 128, 185],
            textColor: 255,
            fontStyle: 'bold',
          },
          columnStyles: {
            0: { fontStyle: 'bold', fillColor: [236, 240, 241] }
          },
          alternateRowStyles: {
            fillColor: [248, 249, 250]
          }
        });

        yPosition = doc.lastAutoTable.finalY + 20;
      });
    } else {
      doc.setFontSize(16);
      doc.text(currentTimetableData.className, 20, yPosition);
      yPosition += 15;

      const tableData = generateTableDataForPDF(currentTimetableData);
      doc.autoTable({
        head: tableData.headers,
        body: tableData.rows,
        startY: yPosition,
        styles: {
          fontSize: 8,
          cellPadding: 2,
        },
        headStyles: {
          fillColor: [41, 128, 185],
          textColor: 255,
          fontStyle: 'bold',
        },
        columnStyles: {
          0: { fontStyle: 'bold', fillColor: [236, 240, 241] }
        },
        alternateRowStyles: {
          fillColor: [248, 249, 250]
        }
      });
    }

    const fileName = `timetable_${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(fileName);
    showToast('PDF downloaded successfully!');
  } catch (error) {
    console.error('PDF generation error:', error);
    alert('Error generating PDF. Please make sure jsPDF library is loaded.');
  }
}

function generateTableDataForPDF(timetable) {
  const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  const { timetableGrid, workingDays, periodsPerDay, breakEnabled, breakStart } = timetable;

  const headers = [['Day/Time']];
  const timeHeaders = [];

  for (let period = 0; period < periodsPerDay; period++) {
    if (breakEnabled && breakStart === period) {
      timeHeaders.push('BREAK');
    } else {
      timeHeaders.push(`Period ${period + 1}`);
    }
  }
  headers[0] = headers[0].concat(timeHeaders);

  const rows = [];
  for (let day = 0; day < workingDays; day++) {
    const row = [days[day]];
    
    for (let period = 0; period < periodsPerDay; period++) {
      if (breakEnabled && breakStart === period) {
        row.push('BREAK');
        continue;
      }
      
      const cell = timetableGrid[period][day];
      let cellContent = '';
      
      if (!cell.subject || cell.subject === '') {
        cellContent = 'Free';
      } else if (cell.subject === 'BREAK') {
        cellContent = 'BREAK';
      } else {
        if (cell.isLab) {
          if (cell.labPart === 1) {
            cellContent = `${cell.subjectCode}\n${cell.subject}\nLab - ${cell.teacher}`;
          } else {
            cellContent = `${cell.subjectCode}\n${cell.subject}\nLab (Cont.) - ${cell.teacher}`;
          }
        } else {
          cellContent = `${cell.subjectCode}\n${cell.subject}\n${cell.teacher}`;
        }
      }
      
      row.push(cellContent);
    }
    rows.push(row);
  }

  return { headers, rows };
}

function generateExcel() {
  try {
    let csvContent = '';
    
    if (currentTimetableData.sections) {
      currentTimetableData.sections.forEach((section, index) => {
        if (index > 0) csvContent += '\n\n';
        csvContent += `${section.className}\n`;
        csvContent += generateCSVContent(section);
      });
    } else {
      csvContent += `${currentTimetableData.className}\n`;
      csvContent += generateCSVContent(currentTimetableData);
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `timetable_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Excel file downloaded successfully!');
  } catch (error) {
    console.error('Excel generation error:', error);
    alert('Error generating Excel file.');
  }
}

function generateCSV() {
  generateExcel();
}

function generateCSVContent(timetable) {
  const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  const { timetableGrid, workingDays, periodsPerDay, breakEnabled, breakStart } = timetable;
  
  let csvContent = 'Day/Time';
  
  for (let period = 0; period < periodsPerDay; period++) {
    if (breakEnabled && breakStart === period) {
      csvContent += ',BREAK';
    } else {
      csvContent += `,Period ${period + 1}`;
    }
  }
  csvContent += '\n';
  
  for (let day = 0; day < workingDays; day++) {
    csvContent += days[day];
    
    for (let period = 0; period < periodsPerDay; period++) {
      if (breakEnabled && breakStart === period) {
        csvContent += ',BREAK';
        continue;
      }
      
      const cell = timetableGrid[period][day];
      let cellContent = '';
      
      if (!cell.subject || cell.subject === '') {
        cellContent = 'Free';
      } else if (cell.subject === 'BREAK') {
        cellContent = 'BREAK';
      } else {
        if (cell.isLab) {
          if (cell.labPart === 1) {
            cellContent = `${cell.subjectCode} ${cell.subject} Lab - ${cell.teacher}`;
          } else {
            cellContent = `${cell.subjectCode} ${cell.subject} Lab (Cont.) - ${cell.teacher}`;
          }
        } else {
          cellContent = `${cell.subjectCode} ${cell.subject} ${cell.teacher}`;
        }
      }
      
      csvContent += `,"${cellContent}"`;
    }
    csvContent += '\n';
  }
  
  return csvContent;
}

window.GeneratorModule = {
  initializeGenerator,
  addSubject,
  removeSubject,
  addTeacherToSubject,
  removeTeacher,
  toggleLabOptions,
  handleTimetableGeneration,
  exportTimetable,
  loadSavedSubjects
};
