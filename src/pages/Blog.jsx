import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSiteContent } from '../content/SiteContent';
import { publicBlogPosts } from '../content/blogPosts';
import Arrow from '../components/Arrow';
import './blog.css';

function BlogHeader() {
  return <header className="blog-header"><Link className="brand" to="/" aria-label="CrewX home">crew<span>X</span><small>WORKFORCE SOLUTION</small></Link><nav aria-label="Blog navigation"><Link to="/blog">All articles</Link><Link to="/">Back to CrewX <Arrow direction="upRight" /></Link></nav></header>;
}
function BlogFooter() {
  return <footer className="blog-footer"><Link to="/" className="blog-wordmark">crew<span>X</span></Link><p>Behind every great event, there’s a great crew.</p><div><Link to="/blog">All articles</Link><Link to="/#services">Our services</Link><Link to="/join">Join the crew</Link><Link to="/events/past">Past events</Link></div></footer>;
}
function readingTime(body) { return Math.max(1, Math.ceil(body.trim().split(/\s+/).length / 200)); }
function Card({ post, index }) {
  return <article className="blog-card"><Link to={`/blog/${post.slug}`}><span className="blog-card-number">{String(index+1).padStart(2,'0')}</span><div><span className="blog-label">{post.category || 'CrewX journal'} · {readingTime(post.body)} MIN READ</span><h2>{post.title}</h2><p>{post.excerpt}</p><span className="blog-read">Read article <Arrow direction="upRight" /></span></div></Link></article>;
}
function Body({ text }) {
  return <div className="blog-body">{text.split(/\r?\n\s*\r?\n/).map((block,index) => {
    const lines = block.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (!lines.length) return null;
    if (lines[0].startsWith('## ')) return <section key={index}><h2>{lines[0].slice(3)}</h2>{lines.length > 1 && <p>{lines.slice(1).join(' ')}</p>}</section>;
    if (lines.every(line => line.startsWith('- '))) return <ul key={index}>{lines.map((line,i)=><li key={i}>{line.slice(2)}</li>)}</ul>;
    return <p key={index}>{lines.join(' ')}</p>;
  })}</div>;
}
function safeInternal(url) {return typeof url === 'string' && /^\/(?!\/)/.test(url) ? url : '/';}
function safeExternal(url) {try {const parsed = new URL(url); return ['https:','http:'].includes(parsed.protocol) ? parsed.href : '';} catch {return '';}}

export function BlogIndex() {
  const { content } = useSiteContent();
  const posts = publicBlogPosts(content.blogPosts);
  return <div className="blog-page"><BlogHeader/><main className="blog-main"><div className="blog-intro"><span className="blog-label">THE CREWX JOURNAL</span><h1>Good events start with <em>good information.</em></h1><p>Practical guides for the people who plan, work at and bring events to life.</p></div><div className="blog-list-heading"><h2>Latest articles</h2><span>{posts.length} {posts.length === 1 ? 'ARTICLE' : 'ARTICLES'}</span></div>{posts.length ? <div className="blog-grid">{posts.map((post,index)=><Card key={post.slug} post={post} index={index}/>)}</div> : <p className="blog-empty">New articles are coming soon.</p>}<section className="blog-bottom-cta"><div><span className="blog-label">NEED A HAND?</span><h2>Let’s make your event happen.</h2></div><Link className="blog-cta-button" to="/#services">Explore our services <Arrow direction="upRight" /></Link></section></main><BlogFooter/></div>;
}

export function BlogArticle() {
  const { slug } = useParams();
  const { content, loading } = useSiteContent();
  const posts = publicBlogPosts(content.blogPosts);
  const post = posts.find(item => item.slug === slug);
  if (!post) return <div className="blog-page"><BlogHeader/><main className="blog-main blog-not-found"><h1>{loading ? 'Loading article…' : 'Article not found.'}</h1>{!loading && <Link to="/blog">Browse all articles</Link>}</main><BlogFooter/></div>;
  const reference = safeExternal(post.referenceUrl);
  const structured = { '@context':'https://schema.org', '@type':'Article', headline:post.title, description:post.excerpt, mainEntityOfPage:`https://teamcrewx.vercel.app/blog/${post.slug}`, author:{'@type':'Organization',name:'CrewX Workforce Solution'}, publisher:{'@type':'Organization',name:'CrewX Workforce Solution'} };
  return <div className="blog-page"><BlogHeader/><main className="blog-main"><article className="blog-article"><Link className="blog-back" to="/blog"><Arrow direction="left" /> All articles</Link><header className="blog-article-header"><span className="blog-label">{post.category || 'CREWX JOURNAL'} · {readingTime(post.body)} MIN READ</span><h1>{post.title}</h1><p>{post.excerpt}</p></header><Body text={post.body}/>{reference && post.referenceTitle && <aside className="blog-reference"><strong>Useful reading</strong><p><a href={reference} target="_blank" rel="noopener noreferrer">{post.referenceTitle} <Arrow direction="upRight" /></a></p></aside>}<aside className="blog-article-cta"><span className="blog-label">KEEP EXPLORING</span><h2>Looking for more?</h2><Link to={safeInternal(post.ctaUrl)}>{post.ctaLabel || 'Explore CrewX'} <Arrow direction="upRight" /></Link></aside><script type="application/ld+json">{JSON.stringify(structured).replace(/</g,'\\u003c')}</script></article>{posts.length > 1 && <section className="blog-related"><div className="blog-list-heading"><h2>More useful reads</h2><Link to="/blog">See all articles <Arrow direction="upRight" /></Link></div><div className="blog-grid">{posts.filter(item=>item.slug!==post.slug).slice(0,2).map((item,index)=><Card key={item.slug} post={item} index={index}/>)}</div></section>}</main><BlogFooter/></div>;
}
