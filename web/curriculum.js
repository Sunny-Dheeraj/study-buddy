export const careers = {
  software: { name:'Software developer', description:'Build and maintain applications with code, data structures, and web fundamentals.', skills:['python','algorithms','web'], project:['Campus event board','Build an event list with search and an add-event form. Decide how to sort dates, store entries, and check what happens when the list is empty.'] },
  analytics: { name:'Data analyst', description:'Turn data into clear answers using queries, statistics, and visualisation.', skills:['python','sql','stats'], project:['College study habits report','Create a small sample dataset, summarise it with SQL, and explain one pattern using a chart and a note about its limits.'] },
  design: { name:'Frontend designer', description:'Turn useful ideas into readable, responsive interfaces.', skills:['web','design','algorithms'], project:['Accessible campus guide','Make a responsive campus guide with a clear reading order. Check keyboard use, label the search field, and test it on a narrow screen.'] },
};

// Each question stores difficulty, interaction format, prompt, options, answer, and feedback.
export const skills = {
  python: {
    name:'Python fundamentals', topic:'Variables, control flow, functions, and collections', hours:4, prerequisite:null,
    resources:[['Python tutorial','Python Software Foundation','Documentation','Easy','https://docs.python.org/3/tutorial/'],['CS50 Python','Harvard University','Course','Medium','https://cs50.harvard.edu/python/']],
    questions:[
      ['Easy','Multiple choice','Which type represents the ordered collection [3, 4, 5]?',['List','Dictionary','Set','String'],'List','Square brackets are used for a list literal. A list keeps its elements in order.'],
      ['Medium','Code tracing','What does this Python code print?\n\nvalues = [3, 4, 5]\nprint(sum(v for v in values if v % 2))', ['7','8','12','4'],'8','The odd numbers 3 and 5 pass the condition. Their sum is 8.'],
      ['Hard','Short answer','What is the output of this code? Enter the printed number.\n\ndef count(items=None):\n    items = [] if items is None else items\n    items.append(1)\n    return len(items)\nprint(count() + count())',[],'2','Each default call creates a new list, appends once, and returns 1.'],
    ],
  },
  algorithms: {
    name:'Data structures', topic:'Stacks, queues, search, and complexity', hours:5, prerequisite:'python',
    resources:[['Algorithms Part I','Princeton University','Course','Medium','https://algs4.cs.princeton.edu/home/'],['Data structures in Python','Python Software Foundation','Documentation','Easy','https://docs.python.org/3/tutorial/datastructures.html']],
    questions:[
      ['Easy','Multiple choice','Which structure removes the oldest item first?',['Stack','Queue','Set','Tree'],'Queue','A queue is first in, first out. A stack is last in, first out.'],
      ['Medium','Code tracing','A stack starts empty. Push 2, push 7, pop once, then push 4. What does the next pop return?',['2','7','4','The stack is empty'],'4','The first pop removes 7. The final push puts 4 on top.'],
      ['Hard','True or false','Binary search on a sorted, indexable array has worst-case O(log n) comparisons.',['True','False'],'True','Each comparison can eliminate roughly half of the remaining search range.'],
    ],
  },
  web: {
    name:'Web development', topic:'Semantic HTML, CSS layout, and browser events', hours:5, prerequisite:null,
    resources:[['Learn web development','MDN','Course','Easy','https://developer.mozilla.org/en-US/docs/Learn_web_development'],['CSS Grid Layout','MDN','Documentation','Medium','https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout'],
      ['Apna College','Apna College','YouTube channel','Easy','https://www.youtube.com/@ApnaCollegeOfficial'],
      ['Namaste JavaScript','Akshay Saini','YouTube playlist','Medium','https://www.youtube.com/playlist?list=PLlasXeu85E9cQ32gLCvAvr9vNaUccPVNP'],
      ['CodeWithHarry','CodeWithHarry','YouTube channel','Easy','https://www.youtube.com/@CodeWithHarry']],
    questions:[
      ['Easy','Multiple choice','Which element should you use for an action that submits a form?',['<span>','<button>','<img>','<article>'],'<button>','A button has native keyboard and form semantics.'],
      ['Medium','True or false','When CSS Grid uses 1fr 2fr, the second track receives two shares of the space available to flexible tracks.',['True','False'],'True','The fr unit distributes available space by the number of shares, subject to the tracks’ sizing constraints.'],
      ['Hard','Short answer','What JavaScript event method cancels a form’s default submission? Enter the method name without parentheses.',[],'preventDefault','Call event.preventDefault() in the submit handler when handling the submission yourself.'],
    ],
  },
  sql: {
    name:'SQL and databases', topic:'Filtering, joins, grouping, and aggregation', hours:4, prerequisite:null,
    resources:[['PostgreSQL tutorial','PostgreSQL','Documentation','Easy','https://www.postgresql.org/docs/current/tutorial.html'],['SQL exercises','PostgreSQL Exercises','Practice','Medium','https://pgexercises.com/']],
    questions:[
      ['Easy','Multiple choice','Which clause filters individual rows before grouping?',['ORDER BY','WHERE','SELECT','HAVING'],'WHERE','WHERE filters individual rows. HAVING filters groups after aggregation.'],
      ['Medium','True or false','A LEFT JOIN preserves left-hand rows that have no right-hand match.',['True','False'],'True','For unmatched left-hand rows, the result has NULL in the right-hand columns.'],
      ['Hard','Short answer','For the values 9, NULL, and 2, what number does COUNT(value) return?',[],'2','COUNT(expression) skips NULL values. COUNT(*) counts all rows.'],
    ],
  },
  stats: {
    name:'Statistics', topic:'Distributions, descriptive statistics, and interpretation', hours:5, prerequisite:null,
    resources:[['Introductory Statistics','OpenStax','Reading','Easy','https://openstax.org/details/books/introductory-statistics-2e'],['Statistics handbook','NIST','Documentation','Hard','https://www.itl.nist.gov/div898/handbook/']],
    questions:[
      ['Easy','Short answer','What is the median of 2, 5, and 9?',[],'5','The median is the middle value after sorting.'],
      ['Medium','Multiple choice','Which measure is usually less affected by a single large outlier?',['Mean','Median','Maximum','Range'],'Median','Moving the largest value farther out does not move the middle position.'],
      ['Hard','True or false','A strong correlation by itself demonstrates that one variable causes the other.',['True','False'],'False','Confounders, reverse causation, or chance can explain correlation.'],
    ],
  },
  design: {
    name:'Interface design', topic:'Usability, information hierarchy, accessibility', hours:4, prerequisite:'web',
    resources:[['Accessibility fundamentals','W3C WAI','Course','Easy','https://www.w3.org/WAI/fundamentals/'],['ARIA Authoring Practices Guide','W3C WAI','Documentation','Hard','https://www.w3.org/WAI/ARIA/apg/']],
    questions:[
      ['Easy','Multiple choice','What makes a required form field easier to identify?',['Color alone','A visible label and required indicator','An unlabeled icon','A smaller font'],'A visible label and required indicator','Provide a visible and programmatically associated name, with clear required-state information.'],
      ['Medium','True or false','Interactive elements should show visible focus when reached by keyboard.',['True','False'],'True','A focus indicator tells keyboard users which element will receive their next action.'],
      ['Hard','Multiple choice','Where should focus return after closing a modal opened by an ordinary button?',['The browser address bar','The end of the page','The opening button, if it still exists','The hidden modal'],'The opening button, if it still exists','Returning focus lets the user continue at the same point in the workflow.'],
    ],
  },
};
