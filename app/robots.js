// Testing release: permit crawling of public pages so crawlers can see their noindex metadata. Keep portal and admin out of crawling.
export default function robots(){return {rules:{userAgent:'*',allow:'/',disallow:['/account','/admin']}};}
