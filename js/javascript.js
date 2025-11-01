        // 오늘 날짜로 초기화
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('dateInput').value = today;
        document.getElementById('dateInput').max = today;

        let selectedData = {
            weather: null,
            mood: null,
            energy: null,
            selfCare: [],
            otherCare: '',
            journal: ''
        };

        let currentCalendarDate = new Date();

        // 페이지 로드시 초기화
        window.onload = function() {
            loadHistory();
            initializeCalendar();
        };

        // 달력 초기화
        function initializeCalendar() {
            renderCalendar();
        }

        // 현재 입력된 데이터 가져오기
        function getCurrentEntry() {
            const date = document.getElementById('dateInput').value;
            return {
                date: date,
                ...selectedData,
                timestamp: new Date().toISOString()
            };
        }

        // 월간 리포트 다운로드
        function downloadMonthlyReport() {
            // 현재 달력에서 보고 있는 날짜 기준으로 변경
            const year = currentCalendarDate.getFullYear();
            const month = currentCalendarDate.getMonth();
            
            const entries = JSON.parse(localStorage.getItem('moodEntries') || '[]');
            const monthlyEntries = entries.filter(entry => {
                const entryDate = new Date(entry.date);
                return entryDate.getFullYear() === year && entryDate.getMonth() === month;
            });

            if (monthlyEntries.length === 0) {
                const monthNames = ['1월', '2월', '3월', '4월', '5월', '6월', 
                                   '7월', '8월', '9월', '10월', '11월', '12월'];
                alert(`${year}년 ${monthNames[month]} 기록이 없습니다!\n\n📅 달력 상단의 "‹ 이전" 또는 "다음 ›" 버튼으로\n다운받을 월로 이동해주세요.`);
                return;
            }

            const monthNames = ['1월', '2월', '3월', '4월', '5월', '6월', 
                               '7월', '8월', '9월', '10월', '11월', '12월'];
            const monthName = monthNames[month];
            
            // 다운로드 옵션 선택
            const choice = confirm('📊 월간 리포트 다운로드\n\n확인: 이미지 파일 (모바일 추천) 📱\n취소: 텍스트 파일 (PC 추천) 💻');
            
            if (choice) {
                downloadReportAsImage(monthlyEntries, year, monthName);
            } else {
                const report = generateMonthlyReport(monthlyEntries, year, monthName);
                downloadTextFile(report, `무드다이어리_${year}년_${monthName}_리포트.txt`);
            }
        }

        // 이미지로 리포트 다운로드
        function downloadReportAsImage(entries, year, monthName) {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            // 캔버스 크기 설정 (세로로 긴 이미지)
            canvas.width = 800;
            canvas.height = 1200;
            
            // 배경색 설정
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // 폰트 설정
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            
            let y = 40; // 시작 y 좌표
            const lineHeight = 35;
            const margin = 50;
            
            // 제목
            ctx.fillStyle = '#2c3e50';
            ctx.font = 'bold 32px Arial, sans-serif';
            ctx.fillText(`📊 ${year}년 ${monthName} 무드 다이어리`, margin, y);
            y += 60;
            
            // 구분선
            ctx.strokeStyle = '#e9ecef';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(margin, y);
            ctx.lineTo(canvas.width - margin, y);
            ctx.stroke();
            y += 40;
            
            // 기본 통계 계산
            const totalDays = entries.length;
            const moods = entries.filter(e => e.mood).map(e => parseInt(e.mood));
            const avgMood = moods.length > 0 ? (moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1) : 0;
            const energies = entries.filter(e => e.energy).map(e => parseInt(e.energy));
            const avgEnergy = energies.length > 0 ? (energies.reduce((a, b) => a + b, 0) / energies.length).toFixed(1) : 0;
            
            // 자기관리 통계
            let exerciseCount = 0, meditationCount = 0, sleepCount = 0;
            entries.forEach(entry => {
                if (entry.selfCare) {
                    if (entry.selfCare.includes('exercise')) exerciseCount++;
                    if (entry.selfCare.includes('meditation')) meditationCount++;
                    if (entry.selfCare.includes('sleep')) sleepCount++;
                }
            });
            
            // 이번 달 요약
            ctx.fillStyle = '#007bff';
            ctx.font = 'bold 24px Arial, sans-serif';
            ctx.fillText('📈 이번 달 요약', margin, y);
            y += 40;
            
            ctx.fillStyle = '#495057';
            ctx.font = '20px Arial, sans-serif';
            ctx.fillText(`• 기록한 날: ${totalDays}일`, margin + 20, y);
            y += lineHeight;
            ctx.fillText(`• 평균 기분: ${avgMood}/10`, margin + 20, y);
            y += lineHeight;
            ctx.fillText(`• 평균 에너지: ${avgEnergy}/5`, margin + 20, y);
            y += 50;
            
            // 자기관리 현황
            ctx.fillStyle = '#28a745';
            ctx.font = 'bold 24px Arial, sans-serif';
            ctx.fillText('🏆 자기관리 실천 현황', margin, y);
            y += 40;
            
            ctx.fillStyle = '#495057';
            ctx.font = '20px Arial, sans-serif';
            ctx.fillText(`• 운동: ${exerciseCount}회 ${exerciseCount >= 10 ? '🔥' : exerciseCount >= 5 ? '👍' : '💪'}`, margin + 20, y);
            y += lineHeight;
            ctx.fillText(`• 명상: ${meditationCount}회 ${meditationCount >= 10 ? '🧘‍♀️' : meditationCount >= 5 ? '🌸' : '🌱'}`, margin + 20, y);
            y += lineHeight;
            ctx.fillText(`• 충분한 잠: ${sleepCount}회 ${sleepCount >= 15 ? '😴' : sleepCount >= 10 ? '💤' : '⏰'}`, margin + 20, y);
            y += 50;
            
            // 베스트 기분의 날
            const bestMood = moods.length > 0 ? Math.max(...moods) : 0;
            const bestDay = entries.find(e => e.mood && parseInt(e.mood) === bestMood);
            
            if (bestDay) {
                ctx.fillStyle = '#ffc107';
                ctx.font = 'bold 24px Arial, sans-serif';
                ctx.fillText('🌟 이번 달 베스트 기분의 날', margin, y);
                y += 40;
                
                ctx.fillStyle = '#495057';
                ctx.font = '20px Arial, sans-serif';
                ctx.fillText(`${bestDay.date} (${bestDay.mood}/10점)`, margin + 20, y);
                y += lineHeight;
                
                if (bestDay.journal) {
                    const journalText = bestDay.journal.length > 50 ? bestDay.journal.substring(0, 50) + '...' : bestDay.journal;
                    ctx.fillText(`"${journalText}"`, margin + 20, y);
                    y += lineHeight;
                }
                y += 30;
            }
            
            // 인사이트
            ctx.fillStyle = '#6f42c1';
            ctx.font = 'bold 24px Arial, sans-serif';
            ctx.fillText('💡 이번 달 인사이트', margin, y);
            y += 40;
            
            ctx.fillStyle = '#495057';
            ctx.font = '18px Arial, sans-serif';
            let insight = '';
            if (avgMood >= 7) {
                insight = '• 전반적으로 좋은 한 달을 보내셨네요! 😊';
            } else if (avgMood >= 5) {
                insight = '• 평범한 한 달이었어요. 다음 달은 더 좋아질 거예요! 💪';
            } else {
                insight = '• 힘든 시간이었지만, 기록하며 노력하신 게 대단해요! 🌱';
            }
            ctx.fillText(insight, margin + 20, y);
            y += 80;
            
            // 마무리
            ctx.fillStyle = '#e91e63';
            ctx.font = 'bold 22px Arial, sans-serif';
            ctx.fillText('🌸 작은 기록이 모여 큰 변화를 만듭니다!', margin, y);
            y += 50;
            
            // 크레딧
            ctx.fillStyle = '#6c757d';
            ctx.font = '16px Arial, sans-serif';
            ctx.fillText('✨ made by 새벽숲', margin, y);
            y += 25;
            ctx.fillText(`생성일: ${new Date().toLocaleDateString('ko-KR')}`, margin, y);
            
            // 이미지 다운로드
            canvas.toBlob(function(blob) {
                const element = document.createElement('a');
                element.href = URL.createObjectURL(blob);
                element.download = `무드다이어리_${year}년_${monthName}_리포트.png`;
                document.body.appendChild(element);
                element.click();
                document.body.removeChild(element);
                
                showAlert('월간 리포트 이미지가 다운로드되었습니다! 📊');
            }, 'image/png');
        }

        // 월간 리포트 생성
        function generateMonthlyReport(entries, year, monthName) {
            const totalDays = entries.length;
            
            // 기분 통계
            const moods = entries.filter(e => e.mood).map(e => parseInt(e.mood));
            const avgMood = moods.length > 0 ? (moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1) : 0;
            const bestMood = moods.length > 0 ? Math.max(...moods) : 0;
            const worstMood = moods.length > 0 ? Math.min(...moods) : 0;

            // 에너지 통계
            const energies = entries.filter(e => e.energy).map(e => parseInt(e.energy));
            const avgEnergy = energies.length > 0 ? (energies.reduce((a, b) => a + b, 0) / energies.length).toFixed(1) : 0;

            // 자기관리 통계
            let exerciseCount = 0, meditationCount = 0, sleepCount = 0;
            entries.forEach(entry => {
                if (entry.selfCare) {
                    if (entry.selfCare.includes('exercise')) exerciseCount++;
                    if (entry.selfCare.includes('meditation')) meditationCount++;
                    if (entry.selfCare.includes('sleep')) sleepCount++;
                }
            });

            // 날씨별 기분 분석
            const weatherMoods = {};
            entries.forEach(entry => {
                if (entry.weather && entry.mood) {
                    if (!weatherMoods[entry.weather]) weatherMoods[entry.weather] = [];
                    weatherMoods[entry.weather].push(parseInt(entry.mood));
                }
            });

            const weatherNames = {
                sunny: '☀️ 맑음', cloudy: '☁️ 흐림', overcast: '⛅ 구름많음',
                rainy: '🌧️ 비', windy: '💨 바람', snowy: '❄️ 눈'
            };

            // 베스트 & 워스트 날
            const bestDay = entries.find(e => e.mood && parseInt(e.mood) === bestMood);
            const worstDay = entries.find(e => e.mood && parseInt(e.mood) === worstMood);

            let report = `📊 ${year}년 ${monthName} 무드 다이어리 리포트\n`;
            report += `=`.repeat(50) + '\n\n';

            report += `📈 이번 달 요약\n`;
            report += `• 기록한 날: ${totalDays}일\n`;
            report += `• 평균 기분: ${avgMood}/10\n`;
            report += `• 평균 에너지: ${avgEnergy}/5\n`;
            report += `• 최고 기분: ${bestMood}/10\n`;
            report += `• 최저 기분: ${worstMood}/10\n\n`;

            report += `🏆 자기관리 실천 현황\n`;
            report += `• 운동: ${exerciseCount}회 ${exerciseCount >= 10 ? '🔥' : exerciseCount >= 5 ? '👍' : '💪'}\n`;
            report += `• 명상: ${meditationCount}회 ${meditationCount >= 10 ? '🧘‍♀️' : meditationCount >= 5 ? '🌸' : '🌱'}\n`;
            report += `• 충분한 잠: ${sleepCount}회 ${sleepCount >= 15 ? '😴' : sleepCount >= 10 ? '💤' : '⏰'}\n\n`;

            if (Object.keys(weatherMoods).length > 0) {
                report += `🌤️ 날씨별 기분 분석\n`;
                Object.keys(weatherMoods).forEach(weather => {
                    const moods = weatherMoods[weather];
                    const avg = (moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1);
                    report += `• ${weatherNames[weather]}: 평균 ${avg}점 (${moods.length}일)\n`;
                });
                report += '\n';
            }

            if (bestDay) {
                report += `🌟 이번 달 베스트 기분의 날\n`;
                report += `${bestDay.date} (${bestDay.mood}/10점)\n`;
                if (bestDay.journal) {
                    report += `"${bestDay.journal.substring(0, 100)}${bestDay.journal.length > 100 ? '...' : ''}"\n`;
                }
                report += '\n';
            }

            if (worstDay && worstDay !== bestDay) {
                report += `💙 힘들었던 날도 소중한 경험\n`;
                report += `${worstDay.date} (${worstDay.mood}/10점)\n`;
                if (worstDay.journal) {
                    report += `"${worstDay.journal.substring(0, 100)}${worstDay.journal.length > 100 ? '...' : ''}"\n`;
                }
                report += '\n';
            }

            report += `💡 이번 달 인사이트\n`;
            if (avgMood >= 7) {
                report += `• 전반적으로 좋은 한 달을 보내셨네요! 😊\n`;
            } else if (avgMood >= 5) {
                report += `• 평범한 한 달이었어요. 다음 달은 더 좋아질 거예요! 💪\n`;
            } else {
                report += `• 힘든 시간이었지만, 기록하며 노력하신 게 대단해요! 🌱\n`;
            }

            if (exerciseCount >= 10) {
                report += `• 운동을 정말 열심히 하셨어요! 건강한 습관 👏\n`;
            }
            if (meditationCount >= 5) {
                report += `• 마음챙김을 잘 실천하고 계시네요! 🧘‍♀️\n`;
            }
            if (sleepCount >= 15) {
                report += `• 충분한 수면으로 건강 관리를 잘하고 계세요! 😴\n`;
            }

            report += `\n💝 다음 달 목표 제안\n`;
            if (exerciseCount < 10) report += `• 운동 횟수 늘리기 (목표: ${exerciseCount + 5}회)\n`;
            if (avgMood < 7) report += `• 기분 좋은 활동 늘리기 (목표: 평균 7점 이상)\n`;
            if (meditationCount < 5) report += `• 마음챙김 시간 갖기 (목표: 주 2회 이상)\n`;

            report += `\n🌸 마무리\n`;
            report += `작은 기록들이 모여 소중한 추억이 되었어요.\n`;
            report += `꾸준히 자신을 돌보시는 모습이 아름답습니다! 💜\n\n`;
            
            report += `✨ made by 새벽숲\n`;
            report += `무드 다이어리와 함께하는 ${year}년 ${monthName}\n`;
            report += `생성일: ${new Date().toLocaleDateString('ko-KR')}\n`;

            return report;
        }

        // 텍스트 파일 다운로드
        function downloadTextFile(content, filename) {
            // UTF-8 BOM 추가로 한글 인코딩 문제 해결
            const BOM = '\uFEFF';
            const element = document.createElement('a');
            const file = new Blob([BOM + content], { type: 'text/plain;charset=utf-8' });
            element.href = URL.createObjectURL(file);
            element.download = filename;
            document.body.appendChild(element);
            element.click();
            document.body.removeChild(element);
            
            showAlert('월간 리포트가 다운로드되었습니다! 📊');
        }

        // 알림 표시
        function showAlert(message, type = 'success') {
            const alert = document.getElementById('saveAlert');
            alert.textContent = message;
            alert.className = `alert ${type}`;
            
            // 에러 스타일 추가
            if (type === 'error') {
                alert.style.backgroundColor = '#f8d7da';
                alert.style.borderColor = '#f5c6cb';
                alert.style.color = '#721c24';
            } else {
                alert.style.backgroundColor = '#d4edda';
                alert.style.borderColor = '#c3e6cb';
                alert.style.color = '#155724';
            }
            
            alert.style.display = 'block';
            setTimeout(() => {
                alert.style.display = 'none';
            }, 3000);
        }

        // 날씨 선택
        document.querySelectorAll('.weather-item').forEach(item => {
            item.addEventListener('click', function() {
                document.querySelectorAll('.weather-item').forEach(i => i.classList.remove('selected'));
                this.classList.add('selected');
                selectedData.weather = this.dataset.weather;
            });
        });

        // 기분 선택
        document.querySelectorAll('.mood-number').forEach(item => {
            item.addEventListener('click', function() {
                document.querySelectorAll('.mood-number').forEach(i => i.classList.remove('selected'));
                this.classList.add('selected');
                selectedData.mood = this.dataset.mood;
            });
        });

        // 에너지 레벨 선택
        document.querySelectorAll('.energy-bar').forEach(item => {
            item.addEventListener('click', function() {
                document.querySelectorAll('.energy-bar').forEach(i => i.classList.remove('selected'));
                this.classList.add('selected');
                selectedData.energy = this.dataset.energy;
            });
        });

        // 자기관리 체크박스
        document.querySelectorAll('.self-care-item').forEach(item => {
            item.addEventListener('click', function() {
                this.classList.toggle('checked');
                const careType = this.dataset.care;
                const checkbox = this.querySelector('.checkbox');
                
                if (this.classList.contains('checked')) {
                    checkbox.textContent = '✓';
                    if (!selectedData.selfCare.includes(careType)) {
                        selectedData.selfCare.push(careType);
                    }
                } else {
                    checkbox.textContent = '';
                    selectedData.selfCare = selectedData.selfCare.filter(c => c !== careType);
                }
            });
        });

        // 기타 자기관리 입력
        document.getElementById('otherCare').addEventListener('input', function() {
            selectedData.otherCare = this.value;
        });

        // 일기 입력
        document.getElementById('journalText').addEventListener('input', function() {
            selectedData.journal = this.value;
        });

        // 기록 저장
        function saveEntry() {
            const entry = getCurrentEntry();
            
            // 미래 날짜 체크
            const today = new Date().toISOString().split('T')[0];
            if (entry.date > today) {
                showAlert('미래 날짜로는 기록할 수 없습니다! 😅', 'error');
                return;
            }

            // localStorage에 저장
            let entries = JSON.parse(localStorage.getItem('moodEntries') || '[]');
            
            // 같은 날짜가 있으면 업데이트, 없으면 추가
            const existingIndex = entries.findIndex(e => e.date === entry.date);
            if (existingIndex !== -1) {
                entries[existingIndex] = entry;
            } else {
                entries.push(entry);
            }
            
            entries.sort((a, b) => new Date(b.date) - new Date(a.date));
            localStorage.setItem('moodEntries', JSON.stringify(entries));

            showAlert('기록이 저장되었습니다! 💾');
            loadHistory();
            renderCalendar();
        }

        // 달력 렌더링
        function renderCalendar() {
            const year = currentCalendarDate.getFullYear();
            const month = currentCalendarDate.getMonth();
            
            document.getElementById('calendarTitle').textContent = `${year}년 ${month + 1}월`;

            const firstDay = new Date(year, month, 1);
            const lastDay = new Date(year, month + 1, 0);
            const firstDayOfWeek = firstDay.getDay();
            const daysInMonth = lastDay.getDate();

            const calendarGrid = document.getElementById('calendarGrid');
            calendarGrid.innerHTML = '';

            // 요일 헤더
            const dayHeaders = ['일', '월', '화', '수', '목', '금', '토'];
            dayHeaders.forEach(day => {
                const dayHeader = document.createElement('div');
                dayHeader.className = 'calendar-day-header';
                dayHeader.textContent = day;
                calendarGrid.appendChild(dayHeader);
            });

            // 이전 달 마지막 날들
            const prevMonth = new Date(year, month - 1, 0);
            for (let i = firstDayOfWeek - 1; i >= 0; i--) {
                const dayElement = createCalendarDay(prevMonth.getDate() - i, year, month - 1, 'other-month');
                calendarGrid.appendChild(dayElement);
            }

            // 현재 달 날들
            for (let day = 1; day <= daysInMonth; day++) {
                const dayElement = createCalendarDay(day, year, month);
                calendarGrid.appendChild(dayElement);
            }

            // 다음 달 첫 날들
            const remainingCells = 42 - (firstDayOfWeek + daysInMonth);
            for (let day = 1; day <= remainingCells; day++) {
                const dayElement = createCalendarDay(day, year, month + 1, 'other-month');
                calendarGrid.appendChild(dayElement);
            }
        }

        // 달력 날짜 셀 생성
        function createCalendarDay(day, year, month, extraClass = '') {
            const dayElement = document.createElement('div');
            dayElement.className = `calendar-day ${extraClass}`;
            
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const today = new Date().toISOString().split('T')[0];
            
            if (dateStr === today && !extraClass) {
                dayElement.classList.add('today');
            }

            const entries = JSON.parse(localStorage.getItem('moodEntries') || '[]');
            const dayEntry = entries.find(entry => entry.date === dateStr);

            if (dayEntry) {
                dayElement.classList.add('has-data');
                dayElement.onclick = () => showDetailModal(dayEntry);
            }

            const dayNumber = document.createElement('div');
            dayNumber.className = 'day-number';
            dayNumber.textContent = day;
            dayElement.appendChild(dayNumber);

            if (dayEntry && !extraClass) {
                if (dayEntry.mood) {
                    const moodEmoji = getMoodEmoji(dayEntry.mood);
                    const dayMood = document.createElement('div');
                    dayMood.className = 'day-mood';
                    dayMood.textContent = moodEmoji;
                    dayElement.appendChild(dayMood);
                }

                const indicators = document.createElement('div');
                indicators.className = 'day-indicators';
                
                if (dayEntry.weather) {
                    const indicator = document.createElement('div');
                    indicator.className = 'day-indicator weather';
                    indicator.title = '날씨 기록됨';
                    indicators.appendChild(indicator);
                }
                
                if (dayEntry.selfCare && dayEntry.selfCare.length > 0) {
                    const indicator = document.createElement('div');
                    indicator.className = 'day-indicator selfcare';
                    indicator.title = '자기관리 기록됨';
                    indicators.appendChild(indicator);
                }
                
                if (dayEntry.journal) {
                    const indicator = document.createElement('div');
                    indicator.className = 'day-indicator journal';
                    indicator.title = '일기 작성됨';
                    indicators.appendChild(indicator);
                }
                
                dayElement.appendChild(indicators);
            }

            return dayElement;
        }

        // 기분에 따른 이모지 반환
        function getMoodEmoji(mood) {
            const moodNum = parseInt(mood);
            if (moodNum >= 9) return '😄';
            if (moodNum >= 7) return '😊';
            if (moodNum >= 5) return '😐';
            if (moodNum >= 3) return '😔';
            return '😢';
        }

        // 달 변경
        function changeMonth(direction) {
            currentCalendarDate.setMonth(currentCalendarDate.getMonth() + direction);
            renderCalendar();
        }

        // 상세 모달 표시
        function showDetailModal(entry) {
            const modal = document.getElementById('detailModal');
            const modalDate = document.getElementById('modalDate');
            const modalContent = document.getElementById('modalContent');

            modalDate.textContent = entry.date;

            const weatherEmoji = {
                sunny: '☀️ 맑음', cloudy: '☁️ 흐림', overcast: '⛅ 구름많음', 
                rainy: '🌧️ 비', windy: '💨 바람', snowy: '❄️ 눈'
            };

            let content = '';

            if (entry.weather) {
                content += `
                    <div class="detail-section">
                        <div class="detail-title">🌤️ 날씨</div>
                        <div class="detail-content">${weatherEmoji[entry.weather] || '미선택'}</div>
                    </div>
                `;
            }

            if (entry.mood) {
                const moodEmoji = getMoodEmoji(entry.mood);
                content += `
                    <div class="detail-section">
                        <div class="detail-title">😊 기분</div>
                        <div class="detail-content">
                            <div class="mood-display">
                                <span>${moodEmoji}</span>
                                <span>${entry.mood}/10</span>
                            </div>
                        </div>
                    </div>
                `;
            }

            if (entry.energy) {
                const energyDots = Array.from({length: 5}, (_, i) => 
                    `<div class="energy-dot ${i < entry.energy ? 'filled' : ''}"></div>`
                ).join('');
                
                content += `
                    <div class="detail-section">
                        <div class="detail-title">⚡ 에너지 레벨</div>
                        <div class="detail-content">
                            ${entry.energy}/5
                            <div class="energy-display">${energyDots}</div>
                        </div>
                    </div>
                `;
            }

            if (entry.selfCare && entry.selfCare.length > 0) {
                const careNames = {
                    exercise: '운동', meditation: '명상', 
                    sleep: '충분한 잠', other: '기타'
                };
                
                let careTags = entry.selfCare.map(care => 
                    `<span class="care-tag">${careNames[care] || care}</span>`
                ).join('');
                
                if (entry.otherCare) {
                    careTags += `<span class="care-tag">${entry.otherCare}</span>`;
                }

                content += `
                    <div class="detail-section">
                        <div class="detail-title">🌱 자기관리</div>
                        <div class="detail-content">
                            <div class="care-list">${careTags}</div>
                        </div>
                    </div>
                `;
            }

            if (entry.journal) {
                content += `
                    <div class="detail-section">
                        <div class="detail-title">📖 감정일기</div>
                        <div class="detail-content">${entry.journal}</div>
                    </div>
                `;
            }

            modalContent.innerHTML = content || '<p style="color: #6c757d;">이 날의 기록이 없습니다.</p>';
            modal.style.display = 'block';
        }

        // 모달 닫기
        function closeModal() {
            document.getElementById('detailModal').style.display = 'none';
        }

        // 도움말 모달 열기
        function showHelpModal() {
            document.getElementById('helpModal').style.display = 'block';
        }

        // 도움말 모달 닫기
        function closeHelpModal() {
            document.getElementById('helpModal').style.display = 'none';
        }

        // 모달 외부 클릭시 닫기
        window.onclick = function(event) {
            const detailModal = document.getElementById('detailModal');
            const helpModal = document.getElementById('helpModal');
            if (event.target === detailModal) {
                closeModal();
            }
            if (event.target === helpModal) {
                closeHelpModal();
            }
        }

        // 히스토리 로드
        function loadHistory() {
            const entries = JSON.parse(localStorage.getItem('moodEntries') || '[]');
            const container = document.getElementById('historyContainer');
            
            if (entries.length === 0) {
                container.innerHTML = '<p style="color: #6c757d; text-align: center;">아직 저장된 기록이 없습니다.</p>';
                return;
            }

            container.innerHTML = entries.slice(0, 5).map(entry => {
                const weatherEmoji = {
                    sunny: '☀️', cloudy: '☁️', overcast: '⛅', 
                    rainy: '🌧️', windy: '💨', snowy: '❄️'
                };
                
                return `
                    <div class="history-item">
                        <div class="history-date">${entry.date}</div>
                        <div>
                            날씨: ${weatherEmoji[entry.weather] || '미선택'} | 
                            기분: ${entry.mood || '미선택'}/10 | 
                            에너지: ${entry.energy || '미선택'}/5
                        </div>
                        <div>자기관리: ${entry.selfCare.length ? entry.selfCare.join(', ') : '없음'}</div>
                        ${entry.journal ? `<div style="margin-top: 8px; font-style: italic;">"${entry.journal.substring(0, 100)}${entry.journal.length > 100 ? '...' : ''}"</div>` : ''}
                    </div>
                `;
            }).join('');
        }

        // 선택된 날짜의 기존 데이터 로드
        document.getElementById('dateInput').addEventListener('change', function() {
            const selectedDate = this.value;
            const entries = JSON.parse(localStorage.getItem('moodEntries') || '[]');
            const existingEntry = entries.find(e => e.date === selectedDate);
            
            if (existingEntry) {
                if (existingEntry.weather) {
                    document.querySelector(`[data-weather="${existingEntry.weather}"]`).click();
                }
                if (existingEntry.mood) {
                    document.querySelector(`[data-mood="${existingEntry.mood}"]`).click();
                }
                if (existingEntry.energy) {
                    document.querySelector(`[data-energy="${existingEntry.energy}"]`).click();
                }
                if (existingEntry.journal) {
                    document.getElementById('journalText').value = existingEntry.journal;
                    selectedData.journal = existingEntry.journal;
                }
                if (existingEntry.otherCare) {
                    document.getElementById('otherCare').value = existingEntry.otherCare;
                    selectedData.otherCare = existingEntry.otherCare;
                }
                existingEntry.selfCare.forEach(care => {
                    const item = document.querySelector(`[data-care="${care}"]`);
                    if (item) item.click();
                });
            } else {
                document.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));
                document.querySelectorAll('.checked').forEach(el => {
                    el.classList.remove('checked');
                    el.querySelector('.checkbox').textContent = '';
                });
                document.getElementById('journalText').value = '';
                document.getElementById('otherCare').value = '';
                selectedData = {
                    weather: null, mood: null, energy: null, 
                    selfCare: [], otherCare: '', journal: ''
                };
            }
        });
