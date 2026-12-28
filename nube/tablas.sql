create table if not exists cuenta (h text primary key, nota text);
create table if not exists doc (h text not null, v integer not null, d text not null, f text not null, primary key (h, v));
