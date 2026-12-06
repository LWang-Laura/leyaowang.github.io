---
layout: editorial
permalink: /
title: "Leyao (Laura) Wang"
redirect_from:
  - /about/
  - /about.html
---

<section class="hero" id="about" aria-labelledby="hero-title">
  <div class="shell hero-grid">
    <div class="hero-copy">
      <p class="eyebrow">Researcher · Yale University</p>
      <h1 id="hero-title">Leyao <span class="name-nickname">(Laura)</span> Wang</h1>
      <p class="hero-affiliation">MSCS (thesis-track) · Yale University · New Haven, CT</p>
      <p class="hero-statement">My research aims to understand and enable reliable lifelong learning in AI systems—moving from static models toward self-evolving agents that remain trustworthy in human–AI collaboration.</p>
      <ul class="profile-links" aria-label="Academic and contact links">
        <li><a href="{{ site.author.googlescholar | escape }}">Google Scholar ↗</a></li>
        <li><a href="https://github.com/{{ site.author.github | escape }}">GitHub ↗</a></li>
        <li><a href="https://www.linkedin.com/in/{{ site.author.linkedin | escape }}/">LinkedIn ↗</a></li>
        <li><a href="mailto:{{ site.author.email | escape }}">Email ↗</a></li>
        {% if site.show_cv %}<li><a href="{{ '/cv/' | relative_url }}">CV ↗</a></li>{% endif %}
      </ul>
      <div class="hero-biography">
        <p>Welcome! I am Leyao (Laura) Wang, an <a href="https://engineering.yale.edu/academic-study/departments/computer-science/graduate-study/master-science-program">MSCS (thesis-track)</a> student at <a href="https://www.yale.edu/"> Yale University</a> co-advised by Prof. <a href="https://www.cs.yale.edu/homes/ying-rex/"> Rex Ying</a> and Prof. <a href="https://armancohan.com/"> Arman Cohan</a>. I received my B.S. from <a href="https://www.vanderbilt.edu/"> Vanderbilt University</a>, graduating <a href="https://registrar.vanderbilt.edu/academic-records/latin-honors.php">summa cum laude</a> (the highest honor), double majoring in <a href="https://engineering.vanderbilt.edu/departments/computer-science/"> Computer Science</a> and <a href="https://as.vanderbilt.edu/math/"> Mathematics</a> and minoring in <a href="https://www.vanderbilt.edu/datascience/"> Data Science</a>. In the past, I was fortunate to work with Dr.<a href="https://tylersnetwork.github.io/"> Tyler Derr</a> and Dr. <a href="https://www.vumc.org/biostatistics/person/zhijun-yin/"> Zhijun Yin</a> at <a href="https://www.vanderbilt.edu/"> Vanderbilt University</a>, Dr. <a href="https://bme.duke.edu/people/pranam-chatterjee/"> Pranam Chatterjee</a> at <a href="https://www.duke.edu/">Duke University</a>, and Dr. <a href="https://people.csail.mit.edu/winstonchen/">Wenqiang Chen</a> from CSAIL at <a href="https://www.mit.edu/">MIT</a>.</p>
      </div>
    </div>
    <figure class="hero-portrait">
      <img src="{{ '/images/laura2.png' | relative_url }}" width="2575" height="3417" alt="Portrait of Leyao (Laura) Wang" fetchpriority="high" decoding="async">
    </figure>
  </div>
</section>

<section class="section" id="research" aria-labelledby="research-title">
  <span id="publications" class="anchor-alias" aria-hidden="true"></span>
  <span id="selected-publications" class="anchor-alias" aria-hidden="true"></span>
  <div class="shell">
    <div class="section-heading">
      <div><p class="section-kicker">01 / Research</p><h2 id="research-title">Research &amp; selected publications</h2></div>
    </div>
    <p class="section-lead">My research aims to understand and enable <strong>reliable lifelong learning in AI systems</strong>—moving from static models toward <strong>self-evolving agents</strong> that continually improve while remaining trustworthy. My work spans three connected directions:</p>
    {% assign marks = "①,②,③,④,⑤" | split: "," %}
    {% for area in site.data.research_areas %}
    <div class="research-direction" id="direction-{{ area.key }}">
      <h3 class="direction-heading"><span class="direction-number" aria-hidden="true">{{ marks[forloop.index0] }}</span><span>{{ area.title }}</span></h3>
      <p class="direction-summary">{{ area.summary }}</p>
      <div class="publication-list">
        {% for ref in area.papers %}{% if ref.featured %}{% assign paper = site.data.publications | where: 'id', ref.id | first %}{% if paper %}{% include editorial-publication.html publication=paper %}{% endif %}{% endif %}{% endfor %}
      </div>
      {% assign also_count = 0 %}{% for ref in area.papers %}{% unless ref.featured %}{% assign also_count = also_count | plus: 1 %}{% endunless %}{% endfor %}
      {% if also_count > 0 %}
      <p class="direction-also">Also: {% assign first = true %}{% for ref in area.papers %}{% unless ref.featured %}{% assign paper = site.data.publications | where: 'id', ref.id | first %}{% if paper %}{% unless first %} · {% endunless %}{% assign first = false %}{% if ref.see %}{% assign see_index = ref.see | minus: 1 %}<a href="#pub-{{ paper.id }}">{{ paper.short | escape }} (see {{ marks[see_index] }})</a>{% else %}<a href="{{ '/publications/' | relative_url }}#pub-{{ paper.id }}">{{ paper.short | escape }}</a>{% endif %}{% endif %}{% endunless %}{% endfor %}</p>
      {% endif %}
    </div>
    {% endfor %}
    <p class="direction-all"><a class="text-link" href="{{ '/publications/' | relative_url }}">All publications <span aria-hidden="true">↗</span></a></p>
  </div>
</section>

<section class="section" id="news" aria-labelledby="news-title">
  <div class="shell">
    <div class="section-heading">
      <div><p class="section-kicker">02 / Updates</p><h2 id="news-title">News</h2></div>
    </div>
    <ol class="news-list">
      {% for item in site.data.news limit:6 %}
        {% assign month = item.date | slice: 0, 2 %}{% assign year = item.date | slice: 3, 4 %}
        <li><time datetime="{{ year }}-{{ month }}">{{ item.date }}</time><div class="news-copy">{{ item.body | markdownify }}</div></li>
      {% endfor %}
    </ol>
    <details class="news-more">
      <summary>View all updates</summary>
      <ol class="news-list" start="7">
        {% for item in site.data.news offset:6 %}
          {% assign month = item.date | slice: 0, 2 %}{% assign year = item.date | slice: 3, 4 %}
          <li><time datetime="{{ year }}-{{ month }}">{{ item.date }}</time><div class="news-copy">{{ item.body | markdownify }}</div></li>
        {% endfor %}
      </ol>
    </details>
  </div>
</section>
