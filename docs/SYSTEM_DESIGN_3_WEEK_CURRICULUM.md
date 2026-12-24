# 3-Week System Design Deep Dive Curriculum

This curriculum follows the book sequence from foundations, to distributed data, to derived data systems. The goal is not just to read the material, but to turn every chapter into interview-ready and product-engineering-ready understanding.

## Daily Study Format

Each day should produce four outputs:

1. Concept notes in your own words
2. One architecture diagram or mental model
3. One practical example connected to MarketPulse
4. Five recall questions for revision

On Day 21, combine these outputs into a single refresher PDF.

## Week 1: Foundations of Data Systems

### Day 1: Data Systems Mindset

Book sequence: opening foundations and the idea of reliable, scalable, maintainable applications.

Focus:
- What makes an application data-intensive
- Reliability, scalability, and maintainability
- Why databases, caches, queues, indexes, streams, and batch jobs are parts of one data system

MarketPulse exercise:
- Draw the first high-level architecture for MarketPulse: web app, API, database, cache, queue, websocket gateway.

Outcome:
- You should be able to explain why system design is mostly about tradeoffs, failure handling, and evolution.

### Day 2: Reliability and Scalability

Book sequence: faults, load, performance, and coping with growth.

Focus:
- Hardware faults, software faults, human errors
- Load parameters
- Latency percentiles
- Throughput
- Vertical vs horizontal scaling

MarketPulse exercise:
- Define load for MarketPulse: active users, orders per second, price updates per second, portfolio reads per second.

Outcome:
- You should be able to describe a system using concrete load and performance numbers.

### Day 3: Maintainability and Evolvability

Book sequence: operability, simplicity, and making change easy.

Focus:
- Operational visibility
- Reducing accidental complexity
- Designing for future changes
- Why clean boundaries matter

MarketPulse exercise:
- Identify module boundaries: auth, market data, orders, portfolio, admin, notifications.

Outcome:
- You should be able to defend why service boundaries and code structure matter before scale arrives.

### Day 4: Data Models

Book sequence: relational model, document model, object-relational mismatch.

Focus:
- Relational vs document modeling
- Normalization vs denormalization
- Many-to-one and many-to-many relationships
- When document databases fit well

MarketPulse exercise:
- Model users, portfolios, holdings, instruments, orders, and trades in both relational and document form.

Outcome:
- You should be able to choose PostgreSQL vs MongoDB for a feature with a clear reason.

### Day 5: Query Languages and Graph Data

Book sequence: declarative querying, MapReduce-style querying, graph-like data models.

Focus:
- Declarative vs imperative querying
- SQL as a contract for what, not how
- Graph relationships
- When graph models are useful

MarketPulse exercise:
- Write example queries: user portfolio, top traded instruments, user-to-watchlist relationships.

Outcome:
- You should be able to explain why query language shapes system flexibility.

### Day 6: Storage and Indexing

Book sequence: hash indexes, SSTables, LSM-trees, B-trees.

Focus:
- How databases find data
- Write-optimized vs read-optimized storage
- B-tree indexes
- LSM-tree compaction
- Index tradeoffs

MarketPulse exercise:
- Decide indexes for users, instruments, orders, and portfolio holdings.

Outcome:
- You should be able to explain why adding an index speeds reads but affects writes and storage.

### Day 7: Analytics Storage and Encoding

Book sequence: transaction processing vs analytics, column storage, encoding formats, schema evolution.

Focus:
- OLTP vs OLAP
- Data warehouses
- Column-oriented storage
- JSON, binary formats, Avro/Protobuf-style schema thinking
- Backward and forward compatibility

MarketPulse exercise:
- Design two data paths: live trading API and analytics dashboard pipeline.

Outcome:
- You should understand why operational databases and analytics systems have different shapes.

## Week 2: Distributed Data

### Day 8: Replication Basics

Book sequence: leaders, followers, sync vs async replication, failover.

Focus:
- Leader-follower replication
- Synchronous vs asynchronous replication
- Failover
- Replication logs

MarketPulse exercise:
- Design database replication for MarketPulse reads and writes.

Outcome:
- You should be able to explain read replicas and why replication lag exists.

### Day 9: Replication Lag and Multi-Leader Systems

Book sequence: read-your-writes, monotonic reads, consistent prefix reads, multi-leader replication.

Focus:
- Read-after-write consistency
- Monotonic reads
- Consistent prefix reads
- Multi-region writes
- Conflict handling

MarketPulse exercise:
- Decide what consistency users need after placing an order.

Outcome:
- You should be able to reason about user-visible consistency, not just database internals.

### Day 10: Leaderless Replication

Book sequence: quorums, sloppy quorum, hinted handoff, concurrent writes.

Focus:
- Quorum reads and writes
- Tunable consistency
- Conflict detection
- Last-write-wins risks
- Version vectors at a high level

MarketPulse exercise:
- Compare leader-based vs leaderless storage for watchlist updates.

Outcome:
- You should understand why distributed writes can create conflicting truths.

### Day 11: Partitioning

Book sequence: key-range partitioning, hash partitioning, hot spots, secondary indexes, rebalancing.

Focus:
- Sharding/partitioning
- Hash vs range partitioning
- Hot partitions
- Global vs local secondary indexes
- Rebalancing

MarketPulse exercise:
- Partition orders by user ID, instrument symbol, and time. Compare tradeoffs.

Outcome:
- You should be able to explain how partition keys affect scale and query performance.

### Day 12: Transactions and ACID

Book sequence: ACID, single-object and multi-object operations, read committed, snapshot isolation.

Focus:
- Atomicity, consistency, isolation, durability
- Dirty reads and dirty writes
- Read committed
- Repeatable read
- Snapshot isolation

MarketPulse exercise:
- Design transaction boundaries for placing a buy order.

Outcome:
- You should be able to explain why order placement needs stronger guarantees than viewing market data.

### Day 13: Isolation Problems and Serializability

Book sequence: lost updates, write skew, phantoms, serial execution, 2PL, SSI.

Focus:
- Lost update
- Write skew
- Phantom reads
- Serializability
- Two-phase locking
- Serializable snapshot isolation

MarketPulse exercise:
- Prevent a user from overspending cash with two simultaneous buy orders.

Outcome:
- You should be able to identify transaction anomalies from real product examples.

### Day 14: Distributed System Failure Models

Book sequence: partial failure, unreliable networks, timeouts, clocks, process pauses.

Focus:
- Partial failure
- Network delays and packet loss
- Timeout uncertainty
- Clock drift
- Monotonic clocks vs wall clocks
- Process pauses

MarketPulse exercise:
- Design retry behavior for order submission when the client times out.

Outcome:
- You should understand why distributed systems are hard even when every individual machine works.

## Week 3: Consistency, Consensus, and Derived Data

### Day 15: Consistency and Linearizability

Book sequence: consistency guarantees, linearizability, cost of linearizability.

Focus:
- Strong vs weak consistency
- Linearizability
- When users need the latest value
- Latency and availability tradeoffs

MarketPulse exercise:
- Decide which MarketPulse flows require strong consistency: login, cash balance, holdings, watchlist, price feed.

Outcome:
- You should be able to choose consistency guarantees per feature.

### Day 16: Ordering, Consensus, and Coordination

Book sequence: ordering and causality, sequence numbers, total order broadcast, 2PC, consensus.

Focus:
- Causality
- Total ordering
- Distributed transactions
- Two-phase commit
- Consensus
- Coordination services

MarketPulse exercise:
- Design an ordered event stream for order lifecycle: created, validated, executed, settled.

Outcome:
- You should understand why ordering is central to correctness in distributed systems.

### Day 17: Batch Processing

Book sequence: Unix tools, MapReduce, distributed filesystems, joins, materialized outputs.

Focus:
- Batch jobs
- MapReduce thinking
- Joins at scale
- Materialized outputs
- Recomputing derived views

MarketPulse exercise:
- Design a nightly batch job for daily portfolio statements and trading summaries.

Outcome:
- You should know when offline batch processing is simpler and safer than realtime computation.

### Day 18: Stream Processing

Book sequence: messaging systems, partitioned logs, databases and streams, CDC, event sourcing.

Focus:
- Event streams
- Message brokers
- Partitioned logs
- Change data capture
- Event sourcing
- Keeping systems in sync

MarketPulse exercise:
- Design realtime price updates and portfolio recalculation using events.

Outcome:
- You should be able to explain Kafka-like systems at a practical product level.

### Day 19: Time, Joins, and Fault Tolerance in Streams

Book sequence: stream processing uses, reasoning about time, stream joins, stream fault tolerance.

Focus:
- Event time vs processing time
- Late events
- Windowing
- Stream joins
- Exactly-once as a practical goal and tradeoff

MarketPulse exercise:
- Join order events with market-price events to compute execution quality.

Outcome:
- You should understand why realtime data is not just “REST but faster.”

### Day 20: Future of Data Systems

Book sequence: data integration, unbundling databases, correctness, integrity, privacy.

Focus:
- Combining specialized tools
- Derived data
- Dataflow-oriented applications
- End-to-end correctness
- Constraints
- Privacy and ethics

MarketPulse exercise:
- Redesign MarketPulse as a dataflow system: commands, events, projections, analytics, audit log.

Outcome:
- You should be able to discuss modern architectures beyond CRUD applications.

### Day 21: Consolidated Revision PDF

Purpose:
- Convert the previous 20 days into one compact refresh document.

PDF structure:

1. One-page system design mental model
2. Reliability, scalability, maintainability cheat sheet
3. Data modeling decision guide
4. Indexing and storage engine summary
5. Encoding and schema evolution summary
6. Replication patterns and tradeoffs
7. Partitioning/sharding decision guide
8. Transaction isolation anomaly table
9. Distributed systems failure checklist
10. Consistency and consensus summary
11. Batch vs stream processing comparison
12. MarketPulse end-to-end architecture case study
13. Interview revision questions
14. Glossary of key terms

Final exercise:
- Produce a 10-15 page PDF from your notes.
- Add diagrams for MarketPulse architecture, order lifecycle, partitioning, replication, and event streaming.
- Keep it concise enough to review before interviews.

## Weekly Review Ritual

At the end of each week:

- Explain the week to an imaginary junior engineer.
- Redraw all diagrams without looking.
- Answer your own recall questions.
- Connect at least three concepts to MarketPulse.
- Write down what you still cannot explain simply.

## Final Outcome

After 3 weeks, you should be able to:

- Explain core data-system concepts clearly
- Make tradeoffs between consistency, availability, latency, and complexity
- Design data-intensive product features
- Discuss database internals at the right depth
- Connect backend implementation choices to system design
- Use MarketPulse as a practical case study in interviews
