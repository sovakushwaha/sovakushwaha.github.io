import { ProjectCarousel } from './project-carousel.js';

// Section Manager Module
export class SectionManager {
    constructor(configManager) {
        this.configManager = configManager;
    }

    escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    safeUrl(value) {
        const url = String(value || '').trim();
        if (!url) return '';

        if (/^(https?:|mailto:|tel:)/i.test(url)) {
            return this.escapeHtml(url);
        }

        if (/^(\/|\.\/|\.\.\/|#|assets\/)/.test(url)) {
            return this.escapeHtml(url);
        }

        return '';
    }

    listItems(items) {
        const values = Array.isArray(items) ? items : [items].filter(Boolean);
        return values.map(item => `<li>${this.escapeHtml(item)}</li>`).join('');
    }

    toggleSection(sectionClass, isEnabled) {
        const section = document.querySelector(`.${sectionClass}`);
        if (!section) return;

        section.hidden = !isEnabled;
        section.style.removeProperty('display');
    }

    updatePageContent(config) {
        const features = {
            about: true,
            research: true,
            why_hire: true,
            passion: true,
            powerbi_projects: true,
            projects: true,
            experience: true,
            education: true,
            skills: true,
            cv: true,
            github_projects: true,
            ...config.features
        };

        this.toggleSection('about', features.about);
        this.toggleSection('research', features.research);
        this.toggleSection('why-hire', features.why_hire);
        this.toggleSection('passion', features.passion);
        this.toggleSection('powerbi-projects', features.powerbi_projects);
        this.toggleSection('analytics-projects', features.projects);
        this.toggleSection('experience', features.experience);
        this.toggleSection('education', features.education);
        this.toggleSection('skills', features.skills);
        this.toggleSection('cv', features.cv);
        this.toggleSection('projects-on-github', features.github_projects);

        this.renderVideos(document.querySelector('.latest-videos'), config.latest_videos, 'h2');

        if (features.about) {
            this.updateAboutSection(config);
        }

        if (features.research) {
            this.updateResearchSection(config);
        }

        if (features.why_hire) {
            this.updateWhyHireSection(config);
        }

        if (features.passion) {
            this.updatePassionSection(config);
        }

        if (features.powerbi_projects) {
            this.updateProjectsSection(config, {
                sectionSelector: '.powerbi-projects',
                configKey: 'powerbi_projects',
                titleKey: 'powerbi_projects'
            });
        }

        if (features.projects) {
            this.updateProjectsSection(config, {
                sectionSelector: '.analytics-projects',
                configKey: 'projects',
                titleKey: 'projects'
            });
        }

        if (features.experience) {
            this.updateExperienceSection(config);
        }

        if (features.education) {
            this.updateEducationSection(config);
        }

        if (features.skills) {
            this.updateSkillsSection(config);
        }

        if (features.github_projects && config.github_projects?.title) {
            const githubProjectsTitle = document.querySelector('.projects-on-github h2');
            if (githubProjectsTitle) {
                githubProjectsTitle.textContent = config.github_projects.title;
            }
        }
    }

    updateAboutSection(config) {
        const aboutSection = document.querySelector('.about');
        if (!aboutSection) return;

        if (config.about?.paragraphs?.length) {
            aboutSection.innerHTML = config.about.paragraphs
                .map(paragraph => `<p>${this.escapeHtml(paragraph)}</p>`)
                .join('');
        } else {
            aboutSection.innerHTML = '<p>Welcome to my portfolio.</p>';
        }
    }

    updateResearchSection(config) {
        const section = document.querySelector('.research');
        const list = section?.querySelector('.research-list');
        const research = config.research;
        if (!section || !list || !research) return;

        const eyebrow = section.querySelector('.research-eyebrow');
        const title = section.querySelector('#research-title');
        const intro = section.querySelector('.research-intro');
        if (eyebrow) eyebrow.textContent = research.eyebrow || 'Research';
        if (title) title.textContent = research.title || '';
        if (intro) {
            intro.textContent = research.intro || '';
            intro.hidden = !research.intro;
        }

        list.replaceChildren();
        const fragment = document.createDocumentFragment();

        (research.items || []).forEach(item => {
            const card = document.createElement('article');
            card.className = 'research-card';

            const highlights = (item.highlights || [])
                .map(point => `<li>${this.escapeHtml(point)}</li>`)
                .join('');

            const topics = (item.topics || [])
                .map(topic => `<span>${this.escapeHtml(topic)}</span>`)
                .join('');

            const logos = (item.badges || []).map(badge => {
                const name = this.escapeHtml(badge.name || '');
                if (!name) return '';
                const logo = this.safeUrl(badge.logo);
                const href = this.safeUrl(badge.url);
                const darken = badge.invert_in_dark ? ' research-logo-darken' : '';
                const img = logo
                    ? `<img class="${darken.trim()}" src="${logo}" alt="${name}" loading="lazy" decoding="async">`
                    : '';
                const label = badge.show_label
                    ? `<span class="research-logo-label">${this.escapeHtml(badge.caption || badge.name || '')}</span>`
                    : '';
                const textFallback = !logo
                    ? `<span class="research-logo-text">${name}</span>`
                    : '';
                const inner = `${img}${label}${textFallback}`;
                if (href) {
                    return `<a class="research-logo" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${name}">${inner}</a>`;
                }
                return `<span class="research-logo" aria-label="${name}">${inner}</span>`;
            }).join('');

            const filename = this.escapeHtml(item.filename || 'publication.md');
            const venue = this.escapeHtml(item.venue || item.status || '');
            const statusText = this.escapeHtml(
                item.status_label || item.mode || 'Accepted for oral presentation'
            );
            const year = this.escapeHtml(item.year || '');

            const metaRows = [
                venue ? { key: 'venue', value: venue } : null,
                statusText ? { key: 'status', value: statusText } : null,
                year ? { key: 'year', value: year } : null
            ].filter(Boolean).map(row => `
                <div class="research-meta-row">
                    <span class="research-meta-key">${row.key}</span>
                    <span class="research-meta-value">${row.value}</span>
                </div>
            `).join('');

            card.innerHTML = `
                <div class="research-filebar" aria-hidden="true">
                    <span class="research-filebar-dots"><span></span><span></span><span></span></span>
                    <span class="research-filename">${filename}</span>
                </div>
                <div class="research-body">
                    ${metaRows ? `<div class="research-meta">${metaRows}</div>` : ''}
                    <h3 class="research-paper-title">${this.escapeHtml(item.title || '')}</h3>
                    ${item.citation ? `<p class="research-citation">${this.escapeHtml(item.citation)}</p>` : ''}
                    ${item.summary ? `<p class="research-summary">${this.escapeHtml(item.summary)}</p>` : ''}
                    ${highlights ? `<ul class="research-highlights">${highlights}</ul>` : ''}
                    <div class="research-footer">
                        ${logos ? `<div class="research-logos" aria-label="Publication bodies">${logos}</div>` : ''}
                        ${topics ? `<div class="research-topics" aria-label="Research topics">${topics}</div>` : ''}
                    </div>
                </div>
            `;
            fragment.appendChild(card);
        });

        list.appendChild(fragment);
    }

    updateWhyHireSection(config) {
        const section = document.querySelector('.why-hire');
        const list = section?.querySelector('.why-hire-list');
        const whyHire = config.why_hire;
        if (!section || !list || !whyHire) return;

        const title = section.querySelector('#why-hire-title');
        const intro = section.querySelector('.why-hire-intro');
        if (title) title.textContent = whyHire.title || '';
        if (intro) intro.textContent = whyHire.intro || '';

        list.replaceChildren();
        const fragment = document.createDocumentFragment();

        (whyHire.items || []).forEach((item, index) => {
            const details = document.createElement('details');
            details.className = 'why-hire-item';
            details.open = index === 0;
            details.innerHTML = `
                <summary>
                    <span>${this.escapeHtml(item.question || '')}</span>
                    <span class="why-hire-toggle" aria-hidden="true"></span>
                </summary>
                <div class="why-hire-answer">
                    <p>${this.escapeHtml(item.answer || '')}</p>
                </div>
            `;
            fragment.appendChild(details);
        });

        list.appendChild(fragment);
    }

    // Shows thumbnails first and loads the YouTube player only when a video is clicked.
    renderVideos(container, videos, headingTag = 'h3') {
        if (!container) return;

        const items = (videos?.items || []).filter(video => /^[A-Za-z0-9_-]{11}$/.test(video?.id || ''));
        container.replaceChildren();
        container.hidden = items.length === 0;
        if (!items.length) return;

        const heading = document.createElement(headingTag);
        heading.className = 'passion-videos-title';
        heading.textContent = videos.title || 'Recent videos';

        const grid = document.createElement('div');
        grid.className = 'passion-videos-grid';

        items.forEach(video => {
            const title = video.title || 'YouTube video';
            const card = document.createElement('div');
            card.className = 'passion-video';

            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'passion-video-play';
            button.setAttribute('aria-label', `Play video: ${title}`);
            button.innerHTML = `
                <img src="https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg" alt="" width="1280" height="720" loading="lazy" decoding="async">
                <span class="passion-video-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"></path></svg>
                </span>
            `;
            button.addEventListener('click', () => {
                const player = document.createElement('iframe');
                player.src = `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`;
                player.title = title;
                player.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
                player.referrerPolicy = 'strict-origin-when-cross-origin';
                player.allowFullscreen = true;
                button.replaceWith(player);
                player.focus();
            });

            const caption = document.createElement('p');
            caption.className = 'passion-video-title';
            caption.textContent = title;

            card.append(button, caption);
            grid.appendChild(card);
        });

        container.append(heading, grid);
    }

    updatePassionSection(config) {
        const section = document.querySelector('.passion');
        const passion = config.passion;
        if (!section || !passion) return;

        const setText = (selector, value) => {
            const element = section.querySelector(selector);
            if (element) element.textContent = value || '';
        };

        setText('.passion-eyebrow', passion.eyebrow);
        setText('#passion-title', passion.title);
        setText('.passion-lead', passion.lead);
        setText('.passion-body', passion.body);

        const topics = section.querySelector('.passion-topics');
        if (topics) {
            topics.replaceChildren();
            (passion.topics || []).forEach(topic => {
                const tag = document.createElement('span');
                tag.textContent = topic;
                topics.appendChild(tag);
            });
        }

        this.renderVideos(section.querySelector('.passion-videos'), passion.videos);

        const cta = section.querySelector('.passion-cta');
        const ctaUrl = this.safeUrl(passion.cta?.url);
        if (cta && ctaUrl) {
            cta.href = ctaUrl;
            cta.setAttribute('aria-label', passion.cta?.label || 'Visit YouTube channel');
            const label = cta.querySelector('span');
            if (label) label.textContent = passion.cta?.label || 'Visit YouTube channel';
        } else if (cta) {
            cta.hidden = true;
        }

        const instagramCta = section.querySelector('.passion-instagram');
        const instagramUrl = this.safeUrl(passion.instagram_cta?.url);
        if (instagramCta && instagramUrl) {
            instagramCta.href = instagramUrl;
            instagramCta.setAttribute(
                'aria-label',
                passion.instagram_cta?.label || 'Follow SovaVerse on Instagram'
            );
            const label = instagramCta.querySelector('span');
            if (label) {
                label.textContent = passion.instagram_cta?.label || 'Follow on Instagram';
            }
        } else if (instagramCta) {
            instagramCta.hidden = true;
        }
    }

    updateProjectsSection(config, options = {}) {
        const sectionSelector = options.sectionSelector || '.analytics-projects';
        const configKey = options.configKey || 'projects';
        const titleKey = options.titleKey || 'projects';
        const projectsSection = document.querySelector(sectionSelector);
        if (!projectsSection) return;

        const titleElement = projectsSection.querySelector('h2');
        if (titleElement) {
            titleElement.textContent = this.configManager.getSectionTitle(titleKey);
        }

        projectsSection.querySelectorAll('.project-item').forEach(item => item.remove());

        const fragment = document.createDocumentFragment();
        const items = config[configKey]?.items || [];

        if (items.length) {
            items.forEach(project => {
                fragment.appendChild(this.createProjectItem(project));
            });
        } else {
            const emptyState = document.createElement('div');
            emptyState.className = 'project-item';
            emptyState.innerHTML = `
                <div class="project-content">
                    <h3>Your Projects Will Appear Here</h3>
                    <p class="date">Coming Soon</p>
                    <ul>
                        <li>Add projects to config.json</li>
                        <li>Include project descriptions and optional screenshots</li>
                        <li>Showcase your best work</li>
                    </ul>
                </div>
            `;
            fragment.appendChild(emptyState);
        }

        projectsSection.appendChild(fragment);
    }

    createProjectItem(project) {
        const projectItem = document.createElement('div');
        projectItem.className = 'project-item';

        const name = this.escapeHtml(project.name || 'Project');
        const date = project.date ? `<p class="date">${this.escapeHtml(project.date)}</p>` : '';
        const descriptionHtml = this.listItems(project.description || 'Project details coming soon.');
        const linksHtml = this.createProjectLinks(project);

        projectItem.innerHTML = `
            <details class="project-details">
                <summary class="project-header">
                    <div class="project-header-content">
                        <h3>${name}</h3>
                        ${date}
                    </div>
                    <div class="project-accordion-toggle" aria-hidden="true">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="6,9 12,15 18,9"></polyline>
                        </svg>
                    </div>
                </summary>
                <div class="project-content">
                    <div class="project-content-desktop">
                        <h3>${name}</h3>
                        ${date}
                    </div>
                    <ul>
                        ${descriptionHtml}
                    </ul>
                    ${linksHtml}
                </div>
            </details>
        `;

        const carousel = new ProjectCarousel(project, {
            safeUrl: value => this.safeUrl(value),
            escapeHtml: value => this.escapeHtml(value)
        }).render();

        if (carousel) {
            projectItem.appendChild(carousel);
        }

        return projectItem;
    }

    createProjectLinks(project) {
        const links = [];

        if (project.link) {
            links.push(typeof project.link === 'object' ? project.link : {
                url: project.link,
                title: 'View Project'
            });
        }

        if (Array.isArray(project.links)) {
            links.push(...project.links);
        }

        const linkHtml = links
            .map(link => {
                const url = this.safeUrl(link?.url);
                if (!url) return '';

                const title = this.escapeHtml(link.title || link.name || 'View Project');
                const projectName = this.escapeHtml(project.name || 'project');
                return `<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${title} for ${projectName}">${title}</a>`;
            })
            .filter(Boolean)
            .join('');

        return linkHtml ? `<div class="project-links">${linkHtml}</div>` : '';
    }

    updateExperienceSection(config) {
        const experienceSection = document.querySelector('.experience');
        if (!experienceSection) return;

        const titleElement = experienceSection.querySelector('h2');
        if (titleElement) {
            titleElement.textContent = this.configManager.getSectionTitle('experience');
        }

        experienceSection.querySelectorAll('.experience-item').forEach(item => item.remove());

        const fragment = document.createDocumentFragment();

        if (config.experience?.jobs?.length) {
            config.experience.jobs.forEach(job => {
                fragment.appendChild(this.createExperienceItem(job));
            });
        } else {
            const emptyState = document.createElement('div');
            emptyState.className = 'experience-item';
            emptyState.innerHTML = `
                <div class="experience-content">
                    <h3>Your Experience Will Appear Here</h3>
                    <p class="date">Ready to showcase your career</p>
                    <ul>
                        <li>Add work experience to config.json</li>
                        <li>Include company logos and concise achievements</li>
                        <li>Highlight measurable impact</li>
                    </ul>
                </div>
            `;
            fragment.appendChild(emptyState);
        }

        experienceSection.appendChild(fragment);
    }

    createExperienceItem(job) {
        const experienceItem = document.createElement('div');
        experienceItem.className = 'experience-item';

        const company = this.escapeHtml(job.company || 'Company');
        const role = this.escapeHtml(job.role || 'Role');
        const date = job.date ? `<p class="date">${this.escapeHtml(job.date)}</p>` : '';
        const responsibilitiesHtml = this.listItems(job.responsibilities || 'Add responsibilities to config.json.');

        const logo = this.safeUrl(job.logo);
        const darkLogo = this.safeUrl(job.logo_dark);
        const logoHtml = logo || darkLogo ? `
            <div class="company-logo">
                ${logo ? `<img src="${logo}" alt="${company} logo" class="light-mode-logo" loading="lazy">` : ''}
                ${darkLogo ? `<img src="${darkLogo}" alt="${company} logo" class="dark-mode-logo" loading="lazy">` : ''}
            </div>
        ` : '';

        experienceItem.innerHTML = `
            <details class="experience-details">
                <summary class="experience-header">
                    <div class="experience-header-content">
                        <h3>${company} | ${role}</h3>
                        ${date}
                    </div>
                    ${logoHtml}
                    <div class="accordion-toggle" aria-hidden="true">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="6,9 12,15 18,9"></polyline>
                        </svg>
                    </div>
                </summary>
                <div class="experience-content">
                    <ul>
                        ${responsibilitiesHtml}
                    </ul>
                </div>
            </details>
        `;

        return experienceItem;
    }

    updateEducationSection(config) {
        const section = document.querySelector('.education');
        const timeline = section?.querySelector('.education-timeline');
        if (!section || !timeline) return;

        const titleElement = section.querySelector('h2');
        if (titleElement) {
            titleElement.textContent = this.configManager.getSectionTitle('education');
        }

        timeline.replaceChildren();
        const fragment = document.createDocumentFragment();

        (config.education?.items || []).forEach(item => {
            fragment.appendChild(this.createEducationItem(item));
        });

        timeline.appendChild(fragment);
    }

    createEducationItem(item) {
        const educationItem = document.createElement('article');
        educationItem.className = 'education-item';

        const institution = this.escapeHtml(item.institution || 'Institution');
        const qualification = this.escapeHtml(item.qualification || 'Qualification');
        const date = this.escapeHtml(item.date || '');
        const status = item.status
            ? `<span class="education-status">${this.escapeHtml(item.status)}</span>`
            : '';
        const details = this.listItems(item.details || []);

        educationItem.innerHTML = `
            <div class="education-marker" aria-hidden="true"></div>
            <div class="education-card">
                <div class="education-heading">
                    <div>
                        <h3>${institution}</h3>
                        <p class="education-qualification">${qualification}</p>
                    </div>
                    ${status}
                </div>
                ${date ? `<p class="education-date">${date}</p>` : ''}
                ${details ? `<ul>${details}</ul>` : ''}
            </div>
        `;

        return educationItem;
    }

    updateSkillsSection(config) {
        const skillsSection = document.querySelector('.skills');
        if (!skillsSection) return;

        const titleElement = skillsSection.querySelector('h2');
        if (titleElement) {
            titleElement.textContent = this.configManager.getSectionTitle('skills');
        }

        const skillsGrid = skillsSection.querySelector('.skills-grid');
        if (!skillsGrid) return;

        const fragment = document.createDocumentFragment();
        skillsGrid.innerHTML = '';

        if (config.skills?.categories?.length) {
            config.skills.categories.forEach(category => {
                fragment.appendChild(this.createSkillCategory(category));
            });
        } else {
            const emptyState = document.createElement('div');
            emptyState.className = 'skill-category';
            emptyState.innerHTML = `
                <h3>Your Skills Will Appear Here</h3>
                <ul>
                    <li>Add technical skills to config.json</li>
                    <li>Organize them into categories</li>
                    <li>Include certifications with links</li>
                </ul>
            `;
            fragment.appendChild(emptyState);
        }

        skillsGrid.appendChild(fragment);
    }

    createSkillCategory(category) {
        const categoryDiv = document.createElement('div');
        categoryDiv.className = 'skill-category';

        const itemsHtml = Array.isArray(category.items)
            ? category.items.map(item => this.createSkillItem(item)).join('')
            : this.createSkillItem(category.items);

        categoryDiv.innerHTML = `
            <h3>${this.escapeHtml(category.name || 'Skills')}</h3>
            <ul>
                ${itemsHtml}
            </ul>
        `;

        return categoryDiv;
    }

    createSkillItem(item) {
        if (typeof item === 'object' && item?.name && item?.url) {
            const url = this.safeUrl(item.url);
            const name = this.escapeHtml(item.name);
            if (url) {
                return `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a></li>`;
            }
            return `<li>${name}</li>`;
        }

        return `<li>${this.escapeHtml(item)}</li>`;
    }
}
