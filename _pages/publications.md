---
layout: glass
title: "Publications"
permalink: /publications/
---

<main id="academic-content" class="publications-page">
{% include glass-paper-symbols.html %}
<section id="all-publications" class="reading-section" aria-labelledby="publications-title">
  <div class="section-line"><h1 id="publications-title" class="page-title">Publications</h1><a target="_blank" rel="noopener noreferrer" href="{{ site.author.googlescholar | escape }}"><svg width="16" height="16" style="vertical-align:-3px;margin-right:4px" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 1.5 9 12 15 22.5 9 12 3Z"></path><path d="M5 12.1v4.2c0 1.2 3.1 3.2 7 3.2s7-2 7-3.2v-4.2l-7 4-7-4Z"></path></svg>Google Scholar ↗</a></div>
  <p class="page-intro"><em>Check my <a href="{{ site.author.googlescholar | escape }}">Google Scholar</a> for the recent updates and details!</em></p>
  {% include glass-paper-key.html %}
  {% assign other = site.data.publications | where_exp: 'pub', 'pub.areas == empty' %}
  {% assign groups = site.data.research_areas | map: 'key' | push: 'other' %}
  {% assign has_other = false %}{% if other.size > 0 %}{% assign has_other = true %}{% endif %}
  {% include glass-tag-filter.html all_count=site.data.publications.size other=has_other %}
  {% assign anchored = ',' %}
  <table id="publications" class="publications-table"><tbody>
  {% for key in groups %}
    {% if key == 'other' %}
      {% assign items = other %}{% assign title = 'Other work' %}{% assign description = '' %}
    {% else %}
      {% assign area = site.data.research_areas | where: 'key', key | first %}
      {% assign items = site.data.publications | where_exp: 'pub', 'pub.areas contains key' %}{% assign title = area.title %}{% assign description = area.description %}
    {% endif %}
    {% if items.size > 0 %}
    <tr class="pub-group" id="area-{{ key }}" data-group="{{ key }}">
      <td colspan="2">
        <div class="category-heading"><h2 id="area-{{ key }}-title">{{ title }}</h2><span>{{ items.size | prepend: '0' | slice: -2, 2 }}</span></div>
        {% if description != '' %}<p class="category-description">{{ description }}</p>{% endif %}
      </td>
    </tr>
    {% for publication in items %}{% assign marker = ',' | append: publication.id | append: ',' %}{% if anchored contains marker %}{% include glass-publication.html publication=publication group=key anchor=false %}{% else %}{% assign anchored = anchored | append: publication.id | append: ',' %}{% include glass-publication.html publication=publication group=key %}{% endif %}{% endfor %}
    {% endif %}
  {% endfor %}
  </tbody></table>
</section>
</main>
